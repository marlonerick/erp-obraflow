import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { orcadoVsRealizado, resumoDaObra } from "@/lib/queries";
import { CATEGORIAS, CATEGORIAS_LANCAMENTO } from "@/lib/domain";
import { moeda, moedaCompacta, numero, percentual } from "@/lib/format";
import {
  BadgeDominio,
  Barra,
  CabecalhoPagina,
  Cartao,
  Indicador,
  Vazio,
} from "@/components/ui";
import { BarraFiltros, CampoBusca, LimparFiltros, SeletorFiltro } from "@/components/filtros";
import { GraficoOrcadoRealizado } from "@/components/graficos";

export const metadata = { title: "Orçamento" };

export default async function PaginaOrcamento({
  params,
  searchParams,
}: PageProps<"/obras/[id]/orcamento">) {
  const { id } = await params;
  const { q = "", categoria = "" } = (await searchParams) as Record<string, string>;

  const [obra, resumo, itens, comparativo] = await Promise.all([
    prisma.obra.findUnique({ where: { id }, select: { nome: true, valorContrato: true, areaConstruida: true } }),
    resumoDaObra(id),
    prisma.itemOrcamento.findMany({
      where: { obraId: id },
      orderBy: { ordem: "asc" },
      include: { etapa: { select: { codigo: true, nome: true } } },
    }),
    orcadoVsRealizado(id),
  ]);

  if (!obra || !resumo) notFound();

  const termo = q.trim().toLowerCase();
  const filtrados = itens.filter((i) => {
    if (categoria && i.categoria !== categoria) return false;
    if (!termo) return true;
    return `${i.codigo} ${i.descricao} ${i.etapa?.nome ?? ""}`.toLowerCase().includes(termo);
  });

  const total = (lista: typeof itens) => lista.reduce((s, i) => s + i.quantidade * i.valorUnitario, 0);
  const orcadoTotal = total(itens);
  const orcadoFiltrado = total(filtrados);
  const bdi = obra.valorContrato > 0 ? ((obra.valorContrato - orcadoTotal) / obra.valorContrato) * 100 : 0;

  // agrupamento por etapa da EAP
  const porEtapa = new Map<string, { rotulo: string; valor: number; itens: number }>();
  for (const i of itens) {
    const chave = i.etapa ? `${i.etapa.codigo} ${i.etapa.nome}` : "Sem etapa vinculada";
    const atual = porEtapa.get(chave) ?? { rotulo: chave, valor: 0, itens: 0 };
    atual.valor += i.quantidade * i.valorUnitario;
    atual.itens += 1;
    porEtapa.set(chave, atual);
  }
  const etapasOrdenadas = [...porEtapa.values()].sort((a, b) => b.valor - a.valor);

  return (
    <>
      <CabecalhoPagina
        titulo="Orçamento"
        descricao="Composições de custo por etapa da EAP, com comparativo entre o previsto e o efetivamente desembolsado."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador
          rotulo="Custo orçado"
          valor={moedaCompacta(orcadoTotal)}
          detalhe={`${numero(itens.length)} itens de composição`}
          tom="info"
        />
        <Indicador
          rotulo="Custo realizado"
          valor={moedaCompacta(resumo.realizado)}
          detalhe={`${percentual(orcadoTotal > 0 ? (resumo.realizado / orcadoTotal) * 100 : 0)} do orçamento`}
          tom={resumo.realizado > orcadoTotal ? "perigo" : "sucesso"}
        />
        <Indicador
          rotulo="BDI implícito"
          valor={percentual(bdi)}
          detalhe={`Contrato ${moedaCompacta(obra.valorContrato)} − custo ${moedaCompacta(orcadoTotal)}`}
          tom="destaque"
        />
        <Indicador
          rotulo="Custo orçado por m²"
          valor={obra.areaConstruida > 0 ? moeda(orcadoTotal / obra.areaConstruida) : "—"}
          detalhe={`${numero(obra.areaConstruida)} m² de área construída`}
          tom="alerta"
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Cartao
          titulo="Orçado × realizado por categoria"
          descricao="Tributos aparecem como realizado sem contrapartida no orçamento de custo direto."
        >
          <GraficoOrcadoRealizado dados={comparativo} />
          <div className="rolagem-x mt-4 border-t border-borda pt-1">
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
                    <td className="num" style={{ color: l.saldo < 0 ? "var(--perigo)" : undefined }}>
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
          titulo="Distribuição por etapa da EAP"
          descricao="Onde o dinheiro do orçamento está concentrado."
          semPadding
        >
          <div className="rolagem-x">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Etapa</th>
                  <th className="num">Itens</th>
                  <th className="num">Orçado</th>
                  <th>Participação</th>
                </tr>
              </thead>
              <tbody>
                {etapasOrdenadas.map((e) => (
                  <tr key={e.rotulo}>
                    <td className="max-w-[18rem] truncate text-sm">{e.rotulo}</td>
                    <td className="num text-xs text-texto-suave">{numero(e.itens)}</td>
                    <td className="num">{moeda(e.valor)}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <Barra
                          valor={orcadoTotal > 0 ? (e.valor / orcadoTotal) * 100 : 0}
                          className="w-20"
                        />
                        <span className="w-11 text-right text-xs tabular-nums text-texto-suave">
                          {percentual(orcadoTotal > 0 ? (e.valor / orcadoTotal) * 100 : 0)}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Cartao>
      </div>

      <div className="mt-6">
        <BarraFiltros>
          <CampoBusca placeholder="Buscar item, código SINAPI ou etapa" />
          <SeletorFiltro parametro="categoria" rotulo="Categoria" opcoes={CATEGORIAS.itens} />
          <LimparFiltros parametros={["q", "categoria"]} />
          <span className="ml-auto text-xs text-texto-suave">
            {numero(filtrados.length)} itens · {moeda(orcadoFiltrado)}
          </span>
        </BarraFiltros>

        <Cartao semPadding>
          {filtrados.length === 0 ? (
            <Vazio titulo="Nenhum item encontrado">Ajuste a busca ou o filtro de categoria.</Vazio>
          ) : (
            <div className="rolagem-x">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Descrição</th>
                    <th>Etapa</th>
                    <th>Categoria</th>
                    <th className="num">Qtd.</th>
                    <th>Un.</th>
                    <th className="num">Unitário</th>
                    <th className="num">Total</th>
                    <th className="num">% do orç.</th>
                  </tr>
                </thead>
                <tbody>
                  {filtrados.map((i) => {
                    const valor = i.quantidade * i.valorUnitario;
                    return (
                      <tr key={i.id}>
                        <td className="font-mono text-xs text-texto-suave">{i.codigo}</td>
                        <td className="max-w-[22rem] truncate">{i.descricao}</td>
                        <td className="max-w-[14rem] truncate text-xs text-texto-suave">
                          {i.etapa ? `${i.etapa.codigo} ${i.etapa.nome}` : "—"}
                        </td>
                        <td>
                          <BadgeDominio catalogo={CATEGORIAS} valor={i.categoria} />
                        </td>
                        <td className="num">{numero(i.quantidade)}</td>
                        <td className="text-xs text-texto-suave">{i.unidade}</td>
                        <td className="num">{moeda(i.valorUnitario)}</td>
                        <td className="num font-medium">{moeda(valor)}</td>
                        <td className="num text-xs text-texto-suave">
                          {percentual(orcadoTotal > 0 ? (valor / orcadoTotal) * 100 : 0, 2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={7} className="px-4 py-2.5 text-right text-xs font-semibold uppercase text-texto-suave">
                      Total {categoria || q ? "filtrado" : "do orçamento"}
                    </td>
                    <td className="num px-4 py-2.5 font-semibold">{moeda(orcadoFiltrado)}</td>
                    <td className="num px-4 py-2.5 text-xs text-texto-suave">
                      {percentual(orcadoTotal > 0 ? (orcadoFiltrado / orcadoTotal) * 100 : 0)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </Cartao>
      </div>
    </>
  );
}
