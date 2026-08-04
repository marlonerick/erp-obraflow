"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { exigirPermissao } from "@/lib/auth";
import { TRANSICOES_SOLICITACAO, type StatusSolicitacao } from "@/lib/domain";

/**
 * Workflow de suprimentos:
 *   rascunho → aguardando aprovação → aprovada → em cotação → pedido emitido
 * Toda transição passa por `mover`, que valida contra TRANSICOES_SOLICITACAO —
 * não existe caminho para pular etapa pela interface nem pela action.
 */
async function mover(solicitacaoId: string, destino: StatusSolicitacao, extra?: object) {
  const atual = await prisma.solicitacaoCompra.findUnique({
    where: { id: solicitacaoId },
    select: { status: true, obraId: true },
  });
  if (!atual) throw new Error("Solicitação não encontrada.");

  const permitidos = TRANSICOES_SOLICITACAO[atual.status as StatusSolicitacao] ?? [];
  if (!permitidos.includes(destino)) {
    throw new Error(`Transição inválida: ${atual.status} → ${destino}.`);
  }

  await prisma.solicitacaoCompra.update({
    where: { id: solicitacaoId },
    data: { status: destino, ...extra },
  });

  revalidatePath("/compras");
  revalidatePath(`/obras/${atual.obraId}/compras`);
  revalidatePath(`/obras/${atual.obraId}`);
  revalidatePath("/");
  return atual.obraId;
}

export async function enviarParaAprovacao(solicitacaoId: string) {
  await exigirPermissao("compras");
  await mover(solicitacaoId, "AGUARDANDO_APROVACAO");
}

export async function aprovarSolicitacao(solicitacaoId: string) {
  const sessao = await exigirPermissao("compras");
  await mover(solicitacaoId, "APROVADA", {
    aprovadorId: sessao.sub,
    dataAprovacao: new Date(),
    motivoRecusa: null,
  });
}

export async function reprovarSolicitacao(solicitacaoId: string, dados: FormData) {
  const sessao = await exigirPermissao("compras");
  const motivo = String(dados.get("motivo") ?? "").trim();
  await mover(solicitacaoId, "REPROVADA", {
    aprovadorId: sessao.sub,
    dataAprovacao: new Date(),
    motivoRecusa: motivo || "Sem justificativa informada.",
  });
}

export async function iniciarCotacao(solicitacaoId: string) {
  await exigirPermissao("compras");
  await mover(solicitacaoId, "EM_COTACAO");
}

export async function cancelarSolicitacao(solicitacaoId: string) {
  await exigirPermissao("compras");
  await mover(solicitacaoId, "CANCELADA");
}

export async function reabrirSolicitacao(solicitacaoId: string) {
  await exigirPermissao("compras");
  await mover(solicitacaoId, "RASCUNHO", { motivoRecusa: null });
}

/**
 * Fecha a cotação vencedora: marca a proposta, emite o pedido de compra com os
 * itens da solicitação e lança a duplicata no contas a pagar.
 */
export async function emitirPedido(cotacaoId: string) {
  await exigirPermissao("compras");

  const cotacao = await prisma.cotacao.findUnique({
    where: { id: cotacaoId },
    include: {
      fornecedor: true,
      solicitacao: { include: { itens: { include: { material: true } }, obra: true } },
    },
  });
  if (!cotacao) throw new Error("Cotação não encontrada.");
  if (cotacao.solicitacao.status !== "EM_COTACAO") {
    throw new Error("A solicitação precisa estar em cotação para emitir o pedido.");
  }

  const obraId = cotacao.solicitacao.obraId;
  const baseValor = cotacao.solicitacao.itens.reduce(
    (s, i) => s + i.quantidade * i.material.precoReferencia,
    0,
  );
  const proporcao = baseValor > 0 ? cotacao.valorTotal / baseValor : 1;

  const ano = new Date().getFullYear();
  const ultimo = await prisma.pedidoCompra.findFirst({
    where: { numero: { startsWith: `PC-${ano}-` } },
    orderBy: { numero: "desc" },
    select: { numero: true },
  });
  const sequencial = String(Number(ultimo?.numero.split("-")[2] ?? 0) + 1).padStart(4, "0");
  const emissao = new Date();
  const prevista = new Date(emissao.getTime() + cotacao.prazoEntregaDias * 86_400_000);

  await prisma.$transaction(async (tx) => {
    await tx.cotacao.updateMany({
      where: { solicitacaoId: cotacao.solicitacaoId },
      data: { selecionada: false },
    });
    await tx.cotacao.update({ where: { id: cotacaoId }, data: { selecionada: true } });

    const pedido = await tx.pedidoCompra.create({
      data: {
        numero: `PC-${ano}-${sequencial}`,
        obraId,
        fornecedorId: cotacao.fornecedorId,
        solicitacaoId: cotacao.solicitacaoId,
        cotacaoId: cotacao.id,
        status: "EMITIDO",
        dataEmissao: emissao,
        dataPrevistaEntrega: prevista,
        condicaoPagamento: cotacao.condicaoPagamento,
        valorTotal: cotacao.valorTotal,
      },
    });

    await tx.itemPedido.createMany({
      data: cotacao.solicitacao.itens.map((i) => ({
        pedidoId: pedido.id,
        materialId: i.materialId,
        quantidade: i.quantidade,
        quantidadeRecebida: 0,
        valorUnitario: Math.round(i.material.precoReferencia * proporcao * 100) / 100,
      })),
    });

    await tx.lancamentoFinanceiro.create({
      data: {
        obraId,
        tipo: "PAGAR",
        categoria: "MATERIAL",
        descricao: `Pedido ${pedido.numero} — ${cotacao.fornecedor.nome}`,
        valor: cotacao.valorTotal,
        dataVencimento: new Date(emissao.getTime() + 30 * 86_400_000),
        status: "PENDENTE",
        formaPagamento: "BOLETO",
        centroCusto: cotacao.solicitacao.obra.codigo,
        fornecedorId: cotacao.fornecedorId,
        pedidoCompraId: pedido.id,
      },
    });

    await tx.solicitacaoCompra.update({
      where: { id: cotacao.solicitacaoId },
      data: { status: "PEDIDO_EMITIDO" },
    });
  });

  revalidatePath("/compras");
  revalidatePath(`/obras/${obraId}/compras`);
  revalidatePath(`/obras/${obraId}/financeiro`);
  revalidatePath(`/obras/${obraId}`);
  revalidatePath("/financeiro");
  revalidatePath("/");
}

/**
 * Recebimento total do pedido: dá entrada no estoque do canteiro e atualiza o
 * saldo por material.
 */
export async function registrarRecebimento(pedidoId: string) {
  const sessao = await exigirPermissao("estoque");

  const pedido = await prisma.pedidoCompra.findUnique({
    where: { id: pedidoId },
    include: { itens: true },
  });
  if (!pedido) throw new Error("Pedido não encontrado.");
  if (pedido.status === "RECEBIDO") return;
  if (pedido.status === "CANCELADO") throw new Error("Pedido cancelado não pode ser recebido.");

  await prisma.$transaction(async (tx) => {
    for (const item of pedido.itens) {
      const pendente = item.quantidade - item.quantidadeRecebida;
      if (pendente <= 0) continue;

      await tx.itemPedido.update({
        where: { id: item.id },
        data: { quantidadeRecebida: item.quantidade },
      });

      await tx.movimentacaoEstoque.create({
        data: {
          obraId: pedido.obraId,
          materialId: item.materialId,
          pedidoId: pedido.id,
          responsavelId: sessao.sub,
          tipo: "ENTRADA",
          quantidade: pendente,
          valorUnitario: item.valorUnitario,
          documento: `Recebimento ${pedido.numero}`,
        },
      });

      await tx.saldoEstoque.upsert({
        where: { obraId_materialId: { obraId: pedido.obraId, materialId: item.materialId } },
        create: {
          obraId: pedido.obraId,
          materialId: item.materialId,
          quantidade: pendente,
          localArmazenamento: "Almoxarifado central",
        },
        update: { quantidade: { increment: pendente } },
      });
    }

    await tx.pedidoCompra.update({
      where: { id: pedido.id },
      data: { status: "RECEBIDO", dataEntrega: new Date() },
    });
  });

  revalidatePath("/compras");
  revalidatePath(`/obras/${pedido.obraId}/compras`);
  revalidatePath(`/obras/${pedido.obraId}`);
  revalidatePath("/");
}
