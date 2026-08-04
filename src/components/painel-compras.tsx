import Link from "next/link";
import { ChevronDown, Truck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { sessaoAtual } from "@/lib/auth";
import {
  podeEditar,
  PRIORIDADES,
  STATUS_PEDIDO,
  STATUS_SOLICITACAO,
  type StatusSolicitacao,
} from "@/lib/domain";
import { STATUS_SOLICITACAO_ABERTA } from "@/lib/queries";
import { data, diasEntre, moeda, moedaCompacta, numero } from "@/lib/format";
import { Badge, BadgeDominio, Cartao, Indicador, Vazio } from "@/components/ui";
import { BarraFiltros, CampoBusca, LimparFiltros, SeletorFiltro } from "@/components/filtros";
import { FluxoCompra } from "@/components/fluxo-compra";
import { AcoesSolicitacao, BotaoEmitirPedido, BotaoReceber } from "@/components/acoes-compra";

export type FiltrosCompras = { q?: string; status?: string; prioridade?: string };

/**
 * Painel de suprimentos. Usado tanto na visão global (/compras) quanto dentro
 * de uma obra (/obras/[id]/compras) — a única diferença é o filtro por obraId.
 */
export async function PainelCompras({
  obraId,
  filtros,
}: {
  obraId?: string;
  filtros: FiltrosCompras;
}) {
  const escopo = obraId ? { obraId } : {};

  const [solicitacoes, pedidos, sessao] = await Promise.all([
    prisma.solicitacaoCompra.findMany({
      where: escopo,
      orderBy: [{ criadoEm: "desc" }],
      include: {
        obra: { select: { id: true, codigo: true, nome: true } },
        solicitante: { select: { nome: true } },
        aprovador: { select: { nome: true } },
        itens: { include: { material: true } },
        cotacoes: { include: { fornecedor: true }, orderBy: { valorTotal: "asc" } },
        pedidos: { select: { id: true, numero: true, status: true } },
      },
    }),
    prisma.pedidoCompra.findMany({
      where: escopo,
      orderBy: { dataPrevistaEntrega: "asc" },
      include: {
        obra: { select: { id: true, codigo: true } },
        fornecedor: { select: { nome: true } },
        itens: { include: { material: true } },
      },
    }),
    sessaoAtual(),
  ]);

  const editavel = podeEditar(sessao?.perfil ?? "", "compras");
  const podeReceber = podeEditar(sessao?.perfil ?? "", "estoque");

  const termo = (filtros.q ?? "").trim().toLowerCase();
  const lista = solicitacoes.filter((s) => {
    if (filtros.status && s.status !== filtros.status) return false;
    if (filtros.prioridade && s.prioridade !== filtros.prioridade) return false;
    if (!termo) return true;
    return [s.numero, s.obra.nome, s.obra.codigo, s.solicitante.nome, ...s.itens.map((i) => i.material.descricao)]
      .join(" ")
      .toLowerCase()
      .includes(termo);
  });

  const abertas = solicitacoes.filter((s) =>
    (STATUS_SOLICITACAO_ABERTA as readonly string[]).includes(s.status),
  );
  const aguardando = solicitacoes.filter((s) => s.status === "AGUARDANDO_APROVACAO");
  const emCotacao = solicitacoes.filter((s) => s.status === "EM_COTACAO");
  const aReceber = pedidos.filter((p) => p.status === "EMITIDO" || p.status === "PARCIAL");
  const atrasados = aReceber.filter((p) => diasEntre(new Date(), p.dataPrevistaEntrega) < 0);

  const valorEstimado = (itens: { quantidade: number; material: { precoReferencia: number } }[]) =>
    itens.reduce((s, i) => s + i.quantidade * i.material.precoReferencia, 0);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador
          rotulo="Solicitações em aberto"
          valor={numero(abertas.length)}
          detalhe={`${numero(aguardando.length)} aguardando aprovação`}
          tom="alerta"
        />
        <Indicador
          rotulo="Em cotação"
          valor={numero(emCotacao.length)}
          detalhe={`${moedaCompacta(emCotacao.reduce((s, c) => s + (c.cotacoes[0]?.valorTotal ?? 0), 0))} na melhor proposta`}
          tom="destaque"
        />
        <Indicador
          rotulo="Pedidos a receber"
          valor={numero(aReceber.length)}
          detalhe={`${moedaCompacta(aReceber.reduce((s, p) => s + p.valorTotal, 0))} comprometidos`}
          tom="info"
        />
        <Indicador
          rotulo="Entregas atrasadas"
          valor={numero(atrasados.length)}
          detalhe={
            atrasados.length
              ? `Pior caso: ${Math.abs(Math.min(...atrasados.map((p) => diasEntre(new Date(), p.dataPrevistaEntrega))))} dias`
              : "Todos os prazos em dia"
          }
          tom={atrasados.length ? "perigo" : "sucesso"}
          icone={<Truck className="size-4" />}
        />
      </div>

      <div className="mt-6">
        <BarraFiltros>
          <CampoBusca placeholder="Buscar por número, material, obra ou solicitante" />
          <SeletorFiltro parametro="status" rotulo="Status" opcoes={STATUS_SOLICITACAO.itens} />
          <SeletorFiltro parametro="prioridade" rotulo="Prioridade" opcoes={PRIORIDADES.itens} />
          <LimparFiltros parametros={["q", "status", "prioridade"]} />
          <span className="ml-auto text-xs text-texto-suave">
            {numero(lista.length)} de {numero(solicitacoes.length)} solicitações
          </span>
        </BarraFiltros>

        <Cartao
          titulo="Solicitações de compra"
          descricao="Clique numa linha para ver itens, cotações e movimentar o fluxo."
          semPadding
        >
          {lista.length === 0 ? (
            <Vazio titulo="Nenhuma solicitação encontrada">
              Ajuste os filtros para ver outras solicitações.
            </Vazio>
          ) : (
            <ul className="divide-y divide-borda">
              {lista.map((s) => {
                const estimado = valorEstimado(s.itens);
                const melhor = s.cotacoes.find((c) => c.selecionada) ?? s.cotacoes[0];
                return (
                  <li key={s.id}>
                    <details className="group">
                      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 hover:bg-superficie-2">
                        <ChevronDown className="size-4 shrink-0 text-texto-fraco transition-transform group-open:rotate-180" />

                        <span className="font-mono text-xs text-texto-suave">{s.numero}</span>

                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm text-texto">
                            {s.itens.length} {s.itens.length === 1 ? "item" : "itens"} ·{" "}
                            {s.itens[0]?.material.descricao ?? "Sem itens"}
                            {s.itens.length > 1 && ` +${s.itens.length - 1}`}
                          </span>
                          <span className="block text-xs text-texto-fraco">
                            {!obraId && `${s.obra.codigo} · `}
                            {s.solicitante.nome} · necessário em {data(s.dataNecessida)}
                          </span>
                        </span>

                        <BadgeDominio catalogo={PRIORIDADES} valor={s.prioridade} />
                        <BadgeDominio catalogo={STATUS_SOLICITACAO} valor={s.status} />
                        <span className="w-28 shrink-0 text-right text-sm tabular-nums text-texto">
                          {moeda(melhor?.valorTotal ?? estimado)}
                        </span>
                      </summary>

                      <div className="space-y-5 border-t border-borda bg-superficie-2 px-5 py-4">
                        <FluxoCompra status={s.status as StatusSolicitacao} />

                        {s.justificativa && (
                          <p className="text-sm text-texto-suave">
                            <span className="rotulo-secao mr-2">Justificativa</span>
                            {s.justificativa}
                          </p>
                        )}

                        {s.motivoRecusa && (
                          <p
                            className="rounded-md px-3 py-2 text-xs"
                            style={{ background: "var(--perigo-fundo)", color: "var(--perigo)" }}
                          >
                            Reprovada por {s.aprovador?.nome ?? "—"}: {s.motivoRecusa}
                          </p>
                        )}

                        {/* Itens */}
                        <div>
                          <p className="rotulo-secao mb-2">Itens solicitados</p>
                          <div className="rolagem-x cartao">
                            <table className="tabela">
                              <thead>
                                <tr>
                                  <th>Código</th>
                                  <th>Material</th>
                                  <th className="num">Qtd.</th>
                                  <th>Un.</th>
                                  <th className="num">Preço ref.</th>
                                  <th className="num">Estimado</th>
                                </tr>
                              </thead>
                              <tbody>
                                {s.itens.map((i) => (
                                  <tr key={i.id}>
                                    <td className="font-mono text-xs text-texto-suave">
                                      {i.material.codigo}
                                    </td>
                                    <td>
                                      {i.material.descricao}
                                      {i.observacao && (
                                        <span className="block text-xs text-texto-fraco">
                                          {i.observacao}
                                        </span>
                                      )}
                                    </td>
                                    <td className="num">{numero(i.quantidade)}</td>
                                    <td className="text-xs text-texto-suave">{i.unidade}</td>
                                    <td className="num">{moeda(i.material.precoReferencia)}</td>
                                    <td className="num">
                                      {moeda(i.quantidade * i.material.precoReferencia)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* Cotações */}
                        {s.cotacoes.length > 0 && (
                          <div>
                            <p className="rotulo-secao mb-2">
                              Mapa de cotação — {s.cotacoes.length} propostas
                            </p>
                            <div className="rolagem-x cartao">
                              <table className="tabela">
                                <thead>
                                  <tr>
                                    <th>Fornecedor</th>
                                    <th className="num">Valor</th>
                                    <th className="num">Δ menor</th>
                                    <th className="num">Prazo</th>
                                    <th>Pagamento</th>
                                    <th></th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {s.cotacoes.map((c, i) => {
                                    const menor = s.cotacoes[0]!.valorTotal;
                                    const delta = ((c.valorTotal - menor) / menor) * 100;
                                    return (
                                      <tr key={c.id}>
                                        <td>
                                          {c.fornecedor.nome}
                                          {c.selecionada && (
                                            <Badge tom="sucesso" className="ml-2">
                                              Vencedora
                                            </Badge>
                                          )}
                                          {c.observacao && (
                                            <span className="block text-xs text-texto-fraco">
                                              {c.observacao}
                                            </span>
                                          )}
                                        </td>
                                        <td className="num font-medium">{moeda(c.valorTotal)}</td>
                                        <td className="num text-xs text-texto-suave">
                                          {i === 0 ? "—" : `+${delta.toFixed(1)}%`}
                                        </td>
                                        <td className="num text-xs">{c.prazoEntregaDias} d</td>
                                        <td className="text-xs text-texto-suave">
                                          {c.condicaoPagamento}
                                        </td>
                                        <td className="text-right">
                                          {s.status === "EM_COTACAO" && (
                                            <BotaoEmitirPedido
                                              cotacaoId={c.id}
                                              editavel={editavel}
                                            />
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        {s.pedidos.length > 0 && (
                          <p className="text-xs text-texto-suave">
                            Pedido gerado:{" "}
                            <span className="font-mono text-texto">{s.pedidos[0]!.numero}</span> ·{" "}
                            {STATUS_PEDIDO.label(s.pedidos[0]!.status)}
                          </p>
                        )}

                        <AcoesSolicitacao
                          solicitacaoId={s.id}
                          status={s.status as StatusSolicitacao}
                          editavel={editavel}
                        />
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
          )}
        </Cartao>
      </div>

      <Cartao
        className="mt-4"
        titulo="Pedidos de compra"
        descricao="Ordenados pela data prevista de entrega. Receber dá entrada automática no estoque do canteiro."
        semPadding
      >
        {pedidos.length === 0 ? (
          <Vazio titulo="Nenhum pedido emitido." />
        ) : (
          <div className="rolagem-x">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Pedido</th>
                  {!obraId && <th>Obra</th>}
                  <th>Fornecedor</th>
                  <th className="num">Itens</th>
                  <th className="num">Valor</th>
                  <th>Pagamento</th>
                  <th className="num">Entrega prevista</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {pedidos.map((p) => {
                  const dias = diasEntre(new Date(), p.dataPrevistaEntrega);
                  const pendente = p.status === "EMITIDO" || p.status === "PARCIAL";
                  return (
                    <tr key={p.id}>
                      <td className="font-mono text-xs">{p.numero}</td>
                      {!obraId && (
                        <td className="text-xs">
                          <Link href={`/obras/${p.obra.id}/compras`} className="link-sutil">
                            {p.obra.codigo}
                          </Link>
                        </td>
                      )}
                      <td className="max-w-[16rem] truncate">{p.fornecedor.nome}</td>
                      <td className="num text-xs text-texto-suave">{numero(p.itens.length)}</td>
                      <td className="num font-medium">{moeda(p.valorTotal)}</td>
                      <td className="text-xs text-texto-suave">{p.condicaoPagamento}</td>
                      <td className="num text-xs">
                        {data(p.dataPrevistaEntrega)}
                        {pendente && dias < 0 && (
                          <span className="block" style={{ color: "var(--perigo)" }}>
                            {Math.abs(dias)} dias em atraso
                          </span>
                        )}
                      </td>
                      <td>
                        <BadgeDominio catalogo={STATUS_PEDIDO} valor={p.status} />
                      </td>
                      <td className="text-right">
                        {pendente && <BotaoReceber pedidoId={p.id} editavel={podeReceber} />}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Cartao>
    </>
  );
}
