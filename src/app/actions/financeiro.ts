"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { exigirPermissao } from "@/lib/auth";

function revalidar(obraId: string) {
  revalidatePath("/financeiro");
  revalidatePath(`/obras/${obraId}/financeiro`);
  revalidatePath(`/obras/${obraId}`);
  revalidatePath("/");
}

/** Baixa do título: marca como liquidado na data de hoje. */
export async function liquidarLancamento(lancamentoId: string) {
  await exigirPermissao("financeiro");

  const lancamento = await prisma.lancamentoFinanceiro.findUnique({
    where: { id: lancamentoId },
    select: { obraId: true, status: true },
  });
  if (!lancamento) throw new Error("Lançamento não encontrado.");
  if (lancamento.status === "PAGO") return;
  if (lancamento.status === "CANCELADO") throw new Error("Lançamento cancelado não pode ser baixado.");

  await prisma.lancamentoFinanceiro.update({
    where: { id: lancamentoId },
    data: { status: "PAGO", dataPagamento: new Date() },
  });

  revalidar(lancamento.obraId);
}

/** Estorna a baixa: volta para pendente ou atrasado conforme o vencimento. */
export async function estornarLancamento(lancamentoId: string) {
  await exigirPermissao("financeiro");

  const lancamento = await prisma.lancamentoFinanceiro.findUnique({
    where: { id: lancamentoId },
    select: { obraId: true, dataVencimento: true },
  });
  if (!lancamento) throw new Error("Lançamento não encontrado.");

  await prisma.lancamentoFinanceiro.update({
    where: { id: lancamentoId },
    data: {
      status: lancamento.dataVencimento < new Date() ? "ATRASADO" : "PENDENTE",
      dataPagamento: null,
    },
  });

  revalidar(lancamento.obraId);
}

export async function cancelarLancamento(lancamentoId: string) {
  await exigirPermissao("financeiro");

  const lancamento = await prisma.lancamentoFinanceiro.update({
    where: { id: lancamentoId },
    data: { status: "CANCELADO", dataPagamento: null },
    select: { obraId: true },
  });

  revalidar(lancamento.obraId);
}
