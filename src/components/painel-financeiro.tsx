import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { sessaoAtual } from "@/lib/auth";
import { fluxoMensal } from "@/lib/queries";
import {
  CATEGORIAS_LANCAMENTO,
  podeEditar,
  STATUS_LANCAMENTO,
  TIPOS_LANCAMENTO,
} from "@/lib/domain";
import { data, diasEntre, mesAno, moeda, moedaCompacta, numero, percentual } from "@/lib/format";
import { BadgeDominio, Barra, Cartao, Indicador, Vazio } from "@/components/ui";
import { BarraFiltros, CampoBusca, LimparFiltros, SeletorFiltro } from "@/components/filtros";
import { GraficoFluxoCaixa } from "@/components/graficos";
import { AcoesLancamento } from "@/components/acoes-financeiro";

export type FiltrosFinanceiro = {
  q?: string;
  tipo?: string;
  status?: string;
  categoria?: string;
};

export async function PainelFinanceiro({
  obraId,
  filtros,
}: {
  obraId?: string;
  filtros: FiltrosFinanceiro;
}) {
  const escopo = obraId ? { obraId } : {};

  const [lancamentos, fluxo, sessao] = await Promise.all([
    prisma.lancamentoFinanceiro.findMany({
      where: escopo,
      orderBy: [{ dataVencimento: "asc" }],
      include: {
        obra: { select: { id: true, codigo: true, nome: true } },
        fornecedor: { select: { nome: true } },
        cliente: { select: { nome: true } },
      },
    }),
    fluxoMensal(obraId, 12),
    sessaoAtual(),
  ]);

  const editavel = podeEditar(sessao?.perfil ?? "", "financeiro");
  const hoje = new Date();

  const termo = (filtros.q ?? "").trim().toLowerCase();
  const lista = lancamentos.filter((l) => {
    if (filtros.tipo && l.tipo !== filtros.tipo) return false;
    if (filtros.status && l.status !== filtros.status) return false;
    if (filtros.categoria && l.categoria !== filtros.categoria) return false;
    if (!termo) return true;
    return [l.descricao, l.obra.codigo, l.obra.nome, l.fornecedor?.nome, l.cliente?.nome, l.documento]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(termo);
  });

  const vivos = lancamentos.filter((l) => l.status !== "CANCELADO");
  const soma = (fn: (l: (typeof vivos)[number]) => boolean) =>
    vivos.filter(fn).reduce((s, l) => s + l.valor, 0);

  const aPagarAberto = soma((l) => l.tipo === "PAGAR" && l.status !== "PAGO");
  const aReceberAberto = soma((l) => l.tipo === "RECEBER" && l.status !== "PAGO");
  const pagoTotal = soma((l) => l.tipo === "PAGAR" && l.status === "PAGO");
  const recebidoTotal = soma((l) => l.tipo === "RECEBER" && l.status === "PAGO");
  const vencidoPagar = soma((l) => l.tipo === "PAGAR" && l.status === "ATRASADO");
  const vencidoReceber = soma((l) => l.tipo === "RECEBER" && l.status === "ATRASADO");

  const proximos30 = vivos.filter(
    (l) =>
      l.status !== "PAGO" &&
      diasEntre(hoje, l.dataVencimento) >= 0 &&
      diasEntre(hoje, l.dataVencimento) <= 30,
  );

  // resumo por categoria (somente saídas)
  const porCategoria = new Map<string, { previsto: number; realizado: number }>();
  for (const l of vivos.filter((x) => x.tipo === "PAGAR")) {
    const atual = porCategoria.get(l.categoria) ?? { previsto: 0, realizado: 0 };
    atual.previsto += l.valor;
    if (l.status === "PAGO") atual.realizado += l.valor;
    porCategoria.set(l.categoria, atual);
  }
  const categorias = [...porCategoria.entries()]
    .map(([categoria, v]) => ({ categoria, ...v }))
    .sort((a, b) => b.previsto - a.previsto);
  const totalSaidas = categorias.reduce((s, c) => s + c.previsto, 0);

  const totalFiltrado = lista.reduce(
    (s, l) => s + (l.status === "CANCELADO" ? 0 : l.tipo === "PAGAR" ? -l.valor : l.valor),
    0,
  );

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador
          rotulo="Contas a pagar em aberto"
          valor={moedaCompacta(aPagarAberto)}
          detalhe={
            vencidoPagar > 0 ? `${moedaCompacta(vencidoPagar)} vencidos` : "Nenhum título vencido"
          }
          tom={vencidoPagar > 0 ? "perigo" : "sucesso"}
        />
        <Indicador
          rotulo="Contas a receber em aberto"
          valor={moedaCompacta(aReceberAberto)}
          detalhe={
            vencidoReceber > 0
              ? `${moedaCompacta(vencidoReceber)} em atraso do cliente`
              : "Recebimentos em dia"
          }
          tom={vencidoReceber > 0 ? "alerta" : "sucesso"}
        />
        <Indicador
          rotulo="Resultado liquidado"
          valor={moedaCompacta(recebidoTotal - pagoTotal)}
          detalhe={`${moedaCompacta(recebidoTotal)} recebidos − ${moedaCompacta(pagoTotal)} pagos`}
          tom={recebidoTotal - pagoTotal < 0 ? "perigo" : "sucesso"}
        />
        <Indicador
          rotulo="Vencimentos em 30 dias"
          valor={numero(proximos30.length)}
          detalhe={moedaCompacta(proximos30.reduce((s, l) => s + l.valor, 0))}
          tom="info"
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Cartao
          className="xl:col-span-2"
          titulo="Fluxo de caixa"
          descricao="Por mês de vencimento, com saldo acumulado do período."
        >
          {fluxo.length ? (
            <>
              <GraficoFluxoCaixa dados={fluxo} />
              <div className="rolagem-x mt-4 border-t border-borda pt-1">
                <table className="tabela">
                  <thead>
                    <tr>
                      <th>Mês</th>
                      <th className="num">Recebimentos</th>
                      <th className="num">Desembolsos</th>
                      <th className="num">Saldo</th>
                      <th className="num">Acumulado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fluxo.map((f) => (
                      <tr key={f.mes}>
                        <td className="text-xs whitespace-nowrap">{mesAno(`${f.mes}-01`)}</td>
                        <td className="num">{moeda(f.entradas)}</td>
                        <td className="num">{moeda(f.saidas)}</td>
                        <td className="num" style={{ color: f.saldo < 0 ? "var(--perigo)" : undefined }}>
                          {moeda(f.saldo)}
                        </td>
                        <td
                          className="num"
                          style={{ color: f.acumulado < 0 ? "var(--perigo)" : undefined }}
                        >
                          {moeda(f.acumulado)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <Vazio titulo="Sem movimentação no período." />
          )}
        </Cartao>

        <Cartao titulo="Desembolso por categoria" descricao="Participação no total a pagar." semPadding>
          {categorias.length ? (
            <div className="rolagem-x">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Categoria</th>
                    <th className="num">Total</th>
                    <th>Participação</th>
                  </tr>
                </thead>
                <tbody>
                  {categorias.map((c) => (
                    <tr key={c.categoria}>
                      <td>
                        <BadgeDominio catalogo={CATEGORIAS_LANCAMENTO} valor={c.categoria} />
                        <span className="mt-1 block text-[0.7rem] text-texto-fraco">
                          {moeda(c.realizado)} já liquidados
                        </span>
                      </td>
                      <td className="num">{moeda(c.previsto)}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <Barra
                            valor={totalSaidas > 0 ? (c.previsto / totalSaidas) * 100 : 0}
                            className="w-16"
                          />
                          <span className="w-10 text-right text-xs tabular-nums text-texto-suave">
                            {percentual(totalSaidas > 0 ? (c.previsto / totalSaidas) * 100 : 0, 0)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Vazio titulo="Nenhum desembolso lançado." />
          )}
        </Cartao>
      </div>

      <div className="mt-6">
        <BarraFiltros>
          <CampoBusca placeholder="Buscar por descrição, fornecedor, cliente ou documento" />
          <SeletorFiltro parametro="tipo" rotulo="Tipo" opcoes={TIPOS_LANCAMENTO.itens} />
          <SeletorFiltro parametro="status" rotulo="Status" opcoes={STATUS_LANCAMENTO.itens} />
          <SeletorFiltro parametro="categoria" rotulo="Categoria" opcoes={CATEGORIAS_LANCAMENTO.itens} />
          <LimparFiltros parametros={["q", "tipo", "status", "categoria"]} />
          <span className="ml-auto text-xs text-texto-suave">
            {numero(lista.length)} títulos · saldo{" "}
            <span
              className="font-medium tabular-nums"
              style={{ color: totalFiltrado < 0 ? "var(--perigo)" : "var(--sucesso)" }}
            >
              {moeda(totalFiltrado)}
            </span>
          </span>
        </BarraFiltros>

        <Cartao semPadding>
          {lista.length === 0 ? (
            <Vazio titulo="Nenhum título encontrado">Ajuste os filtros do razão.</Vazio>
          ) : (
            <div className="rolagem-x">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Vencimento</th>
                    <th>Descrição</th>
                    {!obraId && <th>Obra</th>}
                    <th>Contraparte</th>
                    <th>Categoria</th>
                    <th>Tipo</th>
                    <th className="num">Valor</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((l) => {
                    const dias = diasEntre(hoje, l.dataVencimento);
                    return (
                      <tr key={l.id}>
                        <td className="text-xs whitespace-nowrap">
                          {data(l.dataVencimento)}
                          {l.status === "ATRASADO" && (
                            <span className="block" style={{ color: "var(--perigo)" }}>
                              {Math.abs(dias)} dias
                            </span>
                          )}
                          {l.status === "PAGO" && l.dataPagamento && (
                            <span className="block text-texto-fraco">
                              baixa {data(l.dataPagamento)}
                            </span>
                          )}
                        </td>
                        <td className="max-w-[22rem]">
                          <span className="block truncate">{l.descricao}</span>
                          {l.documento && (
                            <span className="block text-xs text-texto-fraco">{l.documento}</span>
                          )}
                        </td>
                        {!obraId && (
                          <td className="text-xs whitespace-nowrap">
                            <Link href={`/obras/${l.obra.id}/financeiro`} className="link-sutil">
                              {l.obra.codigo}
                            </Link>
                          </td>
                        )}
                        <td className="max-w-[14rem] truncate text-xs text-texto-suave">
                          {l.fornecedor?.nome ?? l.cliente?.nome ?? "—"}
                        </td>
                        <td>
                          <BadgeDominio catalogo={CATEGORIAS_LANCAMENTO} valor={l.categoria} />
                        </td>
                        <td>
                          <BadgeDominio catalogo={TIPOS_LANCAMENTO} valor={l.tipo} />
                        </td>
                        <td
                          className="num font-medium"
                          style={{ color: l.tipo === "PAGAR" ? "var(--perigo)" : "var(--sucesso)" }}
                        >
                          {l.tipo === "PAGAR" ? "−" : "+"}
                          {moeda(l.valor)}
                        </td>
                        <td>
                          <BadgeDominio catalogo={STATUS_LANCAMENTO} valor={l.status} />
                        </td>
                        <td>
                          <AcoesLancamento
                            lancamentoId={l.id}
                            status={l.status}
                            editavel={editavel}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Cartao>
      </div>
    </>
  );
}
