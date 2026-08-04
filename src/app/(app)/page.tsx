import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  ClipboardCheck,
  ShoppingCart,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { fluxoMensal, indicadoresGerais, orcadoVsRealizado } from "@/lib/queries";
import { CATEGORIAS_LANCAMENTO, STATUS_OBRA } from "@/lib/domain";
import { data, moeda, moedaCompacta, numero, percentual } from "@/lib/format";
import {
  BadgeDominio,
  BarraComRotulo,
  CabecalhoPagina,
  Cartao,
  Indicador,
  Vazio,
} from "@/components/ui";
import {
  GraficoAvancoObras,
  GraficoFluxoCaixa,
  GraficoOrcadoRealizado,
} from "@/components/graficos";

export const metadata = { title: "Painel" };

export default async function PaginaPainel() {
  const [ind, comparativo, fluxo] = await Promise.all([
    indicadoresGerais(),
    orcadoVsRealizado(),
    fluxoMensal(undefined, 12),
  ]);

  const emAndamento = ind.obras
    .filter((o) => o.status === "EXECUCAO")
    .sort((a, b) => a.desvioFisico - b.desvioFisico);

  const alertas = [
    ind.atrasadas > 0 && {
      chave: "atraso",
      icone: AlertTriangle,
      tom: "perigo" as const,
      titulo: `${ind.atrasadas} obra${ind.atrasadas > 1 ? "s" : ""} com avanço físico abaixo do previsto`,
      detalhe: emAndamento
        .filter((o) => o.atrasada)
        .map((o) => `${o.codigo} (${percentual(o.desvioFisico)})`)
        .join(" · "),
      href: "/obras",
    },
    ind.aPagarVencidoQtd > 0 && {
      chave: "pagar",
      icone: Wallet,
      tom: "perigo" as const,
      titulo: `${ind.aPagarVencidoQtd} títulos a pagar vencidos`,
      detalhe: `${moeda(ind.aPagarVencido)} em atraso com fornecedores e encargos.`,
      href: "/financeiro?tipo=PAGAR&status=ATRASADO",
    },
    ind.aReceberVencidoQtd > 0 && {
      chave: "receber",
      icone: TrendingUp,
      tom: "alerta" as const,
      titulo: `${ind.aReceberVencidoQtd} medições faturadas em atraso`,
      detalhe: `${moeda(ind.aReceberVencido)} a receber de clientes.`,
      href: "/financeiro?tipo=RECEBER&status=ATRASADO",
    },
    ind.comprasPendentes > 0 && {
      chave: "compras",
      icone: ShoppingCart,
      tom: "alerta" as const,
      titulo: `${ind.comprasPendentes} solicitações de compra em aberto`,
      detalhe: "Aguardando aprovação, cotação ou emissão de pedido.",
      href: "/compras",
    },
    ind.medicoesPendentes > 0 && {
      chave: "medicoes",
      icone: ClipboardCheck,
      tom: "info" as const,
      titulo: `${ind.medicoesPendentes} medições pendentes de aprovação`,
      detalhe: "Boletins em rascunho ou enviados ao cliente.",
      href: "/obras",
    },
  ].filter(Boolean) as Array<{
    chave: string;
    icone: typeof AlertTriangle;
    tom: "perigo" | "alerta" | "info";
    titulo: string;
    detalhe: string;
    href: string;
  }>;

  return (
    <>
      <CabecalhoPagina
        titulo="Painel"
        descricao="Visão consolidada da carteira de obras, custos e pendências operacionais."
      />

      {/* Indicadores */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador
          rotulo="Obras em execução"
          valor={numero(ind.ativas)}
          detalhe={`${ind.atrasadas} com atraso · ${ind.concluidas} concluída${ind.concluidas === 1 ? "" : "s"}`}
          tom="info"
          icone={<Building2 className="size-4" />}
        />
        <Indicador
          rotulo="Carteira contratada"
          valor={moedaCompacta(ind.carteira)}
          detalhe={`${ind.obras.length} obras cadastradas`}
          tom="destaque"
          icone={<TrendingUp className="size-4" />}
        />
        <Indicador
          rotulo="Custo realizado (obras ativas)"
          valor={moedaCompacta(ind.realizado)}
          detalhe={`Orçado ${moedaCompacta(ind.orcado)}`}
          tom={ind.consumoOrcamento > 100 ? "perigo" : "sucesso"}
          icone={<Wallet className="size-4" />}
        />
        <Indicador
          rotulo="Consumo do orçamento"
          valor={percentual(ind.consumoOrcamento)}
          detalhe={
            ind.consumoOrcamento > 100
              ? `Estouro de ${moedaCompacta(ind.realizado - ind.orcado)}`
              : `Saldo de ${moedaCompacta(ind.orcado - ind.realizado)}`
          }
          tom={ind.consumoOrcamento > 100 ? "perigo" : "sucesso"}
          icone={<ClipboardCheck className="size-4" />}
        />
      </div>

      {/* Alertas */}
      {alertas.length > 0 && (
        <div className="mt-6">
          <h2 className="rotulo-secao mb-2.5">Requer atenção</h2>
          <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
            {alertas.map(({ chave, icone: Icone, tom, titulo, detalhe, href }) => (
              <Link
                key={chave}
                href={href}
                className="cartao group flex items-start gap-3 p-4 transition-colors hover:border-borda-forte"
              >
                <span className={`badge badge-${tom} mt-0.5 size-7 shrink-0 justify-center p-0`}>
                  <Icone className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-texto">{titulo}</span>
                  <span className="mt-0.5 block truncate text-xs text-texto-suave">{detalhe}</span>
                </span>
                <ArrowRight className="mt-1 size-4 shrink-0 text-texto-fraco transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Gráficos */}
      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <Cartao
          className="xl:col-span-2"
          titulo="Fluxo de caixa consolidado"
          descricao="Recebimentos de medições e desembolsos por mês de vencimento, com saldo acumulado."
        >
          {fluxo.length ? (
            <GraficoFluxoCaixa dados={fluxo} />
          ) : (
            <Vazio titulo="Sem lançamentos no período." />
          )}
        </Cartao>

        <Cartao
          titulo="Avanço físico por obra"
          descricao="Barras em vermelho indicam obras com desvio maior que 5 p.p. em relação ao cronograma."
        >
          {emAndamento.length ? (
            <GraficoAvancoObras
              dados={emAndamento.map((o) => ({
                obra: o.codigo,
                avanco: o.avancoFisico,
                previsto: o.avancoPrevisto,
                atrasada: o.atrasada,
              }))}
            />
          ) : (
            <Vazio titulo="Nenhuma obra em execução." />
          )}
        </Cartao>
      </div>

      <div className="mt-4 space-y-4">
        <Cartao
          titulo="Orçado × realizado por categoria"
          descricao="Consolidado de todas as obras. Tributos não entram no orçamento de custo direto."
        >
          <GraficoOrcadoRealizado dados={comparativo} />

          <div className="rolagem-x mt-5 border-t border-borda pt-1">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Categoria</th>
                  <th className="num">Orçado</th>
                  <th className="num">Realizado</th>
                  <th className="num">Saldo</th>
                  <th className="num">Consumo</th>
                </tr>
              </thead>
              <tbody>
                {comparativo.map((l) => (
                  <tr key={l.categoria}>
                    <td>{CATEGORIAS_LANCAMENTO.label(l.categoria)}</td>
                    <td className="num">{l.orcado ? moeda(l.orcado) : "—"}</td>
                    <td className="num">{moeda(l.realizado)}</td>
                    <td
                      className="num"
                      style={{ color: l.saldo < 0 ? "var(--perigo)" : undefined }}
                    >
                      {l.orcado ? moeda(l.saldo) : "não orçado"}
                    </td>
                    <td className="num">{l.consumo === null ? "—" : percentual(l.consumo)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Cartao>

        <Cartao
          titulo="Carteira de obras"
          descricao="Ordenada pelo maior desvio de cronograma."
          semPadding
          acoes={
            <Link href="/obras" className="btn btn-secundario btn-sm">
              Ver todas
            </Link>
          }
        >
          <div className="rolagem-x">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Obra</th>
                  <th>Status</th>
                  <th>Avanço</th>
                  <th className="num">Contrato</th>
                  <th className="num">Prazo</th>
                </tr>
              </thead>
              <tbody>
                {[...ind.obras]
                  .sort((a, b) => a.desvioFisico - b.desvioFisico)
                  .map((o) => (
                    <tr key={o.id}>
                      <td>
                        <Link href={`/obras/${o.id}`} className="block max-w-[16rem]">
                          <span className="block truncate text-sm font-medium text-texto hover:text-acento">
                            {o.nome}
                          </span>
                          <span className="block text-xs text-texto-fraco">
                            {o.codigo} · {o.cidade}/{o.uf}
                          </span>
                        </Link>
                      </td>
                      <td>
                        <BadgeDominio catalogo={STATUS_OBRA} valor={o.status} />
                      </td>
                      <td>
                        <BarraComRotulo
                          valor={o.avancoFisico}
                          tom={o.atrasada ? "perigo" : o.status === "CONCLUIDA" ? "sucesso" : "info"}
                        />
                      </td>
                      <td className="num">{moedaCompacta(o.valorContrato)}</td>
                      <td className="num text-xs text-texto-suave">
                        {o.status === "CONCLUIDA"
                          ? data(o.dataFim)
                          : o.diasRestantes < 0
                            ? `${Math.abs(o.diasRestantes)} d vencido`
                            : `${o.diasRestantes} d`}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Cartao>
      </div>
    </>
  );
}
