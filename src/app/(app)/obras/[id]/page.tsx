import Link from "next/link";
import { notFound } from "next/navigation";
import { CloudRain, FileText, HardHat, Package } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { curvaS, orcadoVsRealizado, resumoDaObra } from "@/lib/queries";
import { CATEGORIAS_LANCAMENTO, CLIMAS, STATUS_MEDICAO } from "@/lib/domain";
import { data, moeda, numero, percentual } from "@/lib/format";
import { BadgeDominio, Barra, Campo, Cartao, Vazio } from "@/components/ui";
import { GraficoCurvaS, GraficoOrcadoRealizado } from "@/components/graficos";

export async function generateMetadata({ params }: PageProps<"/obras/[id]">) {
  const { id } = await params;
  const obra = await prisma.obra.findUnique({ where: { id }, select: { nome: true } });
  return { title: obra?.nome ?? "Obra" };
}

export default async function PaginaResumoObra({ params }: PageProps<"/obras/[id]">) {
  const { id } = await params;

  const [obra, resumo, comparativo, curva, medicoes, diarios, estoque, equipe, documentos] =
    await Promise.all([
      prisma.obra.findUnique({
        where: { id },
        include: { cliente: true, responsavel: { select: { nome: true, cargo: true } } },
      }),
      resumoDaObra(id),
      orcadoVsRealizado(id),
      curvaS(id),
      prisma.medicao.findMany({
        where: { obraId: id },
        orderBy: { numero: "desc" },
        take: 5,
      }),
      prisma.diarioObra.findMany({
        where: { obraId: id },
        orderBy: { data: "desc" },
        take: 4,
        include: { autor: { select: { nome: true } } },
      }),
      prisma.saldoEstoque.findMany({
        where: { obraId: id, quantidade: { gt: 0 } },
        orderBy: { quantidade: "desc" },
        take: 6,
        include: { material: true },
      }),
      prisma.alocacaoFuncionario.findMany({
        where: { obraId: id, dataFim: null },
        include: { funcionario: true },
      }),
      prisma.documento.findMany({ where: { obraId: id }, orderBy: { criadoEm: "desc" }, take: 6 }),
    ]);

  if (!obra || !resumo) notFound();

  const custoDiario = equipe.reduce((s, a) => s + a.funcionario.custoDiario, 0);
  const margem = resumo.valorContrato - resumo.custoProjetado;

  return (
    <div className="grid gap-4 xl:grid-cols-3">
      {/* Coluna principal */}
      <div className="space-y-4 xl:col-span-2">
        <Cartao
          titulo="Curva S — avanço físico × financeiro"
          descricao="Cada ponto é uma medição. A linha tracejada é o avanço previsto pelo cronograma contratual."
        >
          {curva.length > 1 ? (
            <>
              <GraficoCurvaS dados={curva} />
              <div className="rolagem-x mt-4 border-t border-borda pt-1">
                <table className="tabela">
                  <thead>
                    <tr>
                      <th>Medição</th>
                      <th>Período</th>
                      <th className="num">Previsto</th>
                      <th className="num">Físico</th>
                      <th className="num">Financeiro</th>
                    </tr>
                  </thead>
                  <tbody>
                    {curva.slice(-6).map((p) => (
                      <tr key={p.rotulo}>
                        <td className="font-mono text-xs">{p.rotulo}</td>
                        <td className="text-xs text-texto-suave">{data(p.periodo)}</td>
                        <td className="num">{percentual(p.previsto)}</td>
                        <td className="num">{percentual(p.fisico)}</td>
                        <td className="num">{percentual(p.financeiro)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <Vazio titulo="Sem medições suficientes">
              A curva S é montada a partir das medições registradas.
            </Vazio>
          )}
        </Cartao>

        <Cartao
          titulo="Orçado × realizado"
          descricao="Comparativo por categoria de custo desta obra."
          acoes={
            <Link href={`/obras/${id}/orcamento`} className="btn btn-secundario btn-sm">
              Abrir orçamento
            </Link>
          }
        >
          {comparativo.length ? (
            <>
              <GraficoOrcadoRealizado dados={comparativo} />
              <div className="rolagem-x mt-4 border-t border-borda pt-1">
                <table className="tabela">
                  <thead>
                    <tr>
                      <th>Categoria</th>
                      <th className="num">Orçado</th>
                      <th className="num">Realizado</th>
                      <th className="num">Saldo</th>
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <Vazio titulo="Orçamento ainda não lançado." />
          )}
        </Cartao>

        <Cartao
          titulo="Diário de obra"
          descricao="Últimos registros do responsável em campo."
          semPadding
        >
          {diarios.length ? (
            <ul className="divide-y divide-borda">
              {diarios.map((d) => (
                <li key={d.id} className="p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-texto">{data(d.data)}</span>
                    <BadgeDominio catalogo={CLIMAS} valor={d.climaManha} />
                    <span className="flex items-center gap-1 text-xs text-texto-fraco">
                      <CloudRain className="size-3.5" />
                      {numero(d.temperatura ?? 0)} °C
                    </span>
                    <span className="flex items-center gap-1 text-xs text-texto-fraco">
                      <HardHat className="size-3.5" />
                      {d.efetivoTotal} no efetivo
                    </span>
                    <span className="ml-auto text-xs text-texto-fraco">{d.autor.nome}</span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-texto-suave">
                    {d.atividades}
                  </p>
                  {d.ocorrencias && (
                    <p
                      className="mt-2 rounded-md px-2.5 py-1.5 text-xs"
                      style={{ background: "var(--alerta-fundo)", color: "var(--alerta)" }}
                    >
                      Ocorrência: {d.ocorrencias}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <Vazio titulo="Nenhum registro no diário desta obra." />
          )}
        </Cartao>
      </div>

      {/* Coluna lateral */}
      <div className="space-y-4">
        <Cartao titulo="Dados do contrato">
          <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
            <Campo rotulo="Cliente">{obra.cliente.nome}</Campo>
            <Campo rotulo="Responsável técnico">
              {obra.responsavel.nome}
              <span className="block text-xs text-texto-fraco">{obra.responsavel.cargo}</span>
            </Campo>
            <Campo rotulo="Endereço">
              {obra.endereco}
              <span className="block text-xs text-texto-fraco">
                {obra.cidade}/{obra.uf} {obra.cep ? `· ${obra.cep}` : ""}
              </span>
            </Campo>
            <Campo rotulo="Área construída">{numero(obra.areaConstruida)} m²</Campo>
            <Campo rotulo="Custo por m² (realizado)">
              {obra.areaConstruida > 0 ? moeda(resumo.realizado / obra.areaConstruida) : "—"}
            </Campo>
            <Campo rotulo="Margem projetada">
              <span style={{ color: margem < 0 ? "var(--perigo)" : "var(--sucesso)" }}>
                {moeda(margem)}
              </span>
              <span className="block text-xs text-texto-fraco">
                Custo projetado no ritmo atual: {moeda(resumo.custoProjetado)}
              </span>
            </Campo>
            {obra.descricao && <Campo rotulo="Escopo">{obra.descricao}</Campo>}
          </dl>
        </Cartao>

        <Cartao titulo="Medições" descricao="Boletins mais recentes." semPadding>
          {medicoes.length ? (
            <div className="rolagem-x">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Nº</th>
                    <th>Período</th>
                    <th className="num">Valor</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {medicoes.map((m) => (
                    <tr key={m.id}>
                      <td className="font-mono text-xs">{String(m.numero).padStart(2, "0")}</td>
                      <td className="text-xs text-texto-suave">
                        {data(m.periodoInicio)} – {data(m.periodoFim)}
                        <span className="block text-texto-fraco">
                          acum. {percentual(m.percentualAcumulado)}
                        </span>
                      </td>
                      <td className="num">{moeda(m.valorMedido)}</td>
                      <td>
                        <BadgeDominio catalogo={STATUS_MEDICAO} valor={m.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Vazio titulo="Nenhuma medição registrada." />
          )}
        </Cartao>

        <Cartao titulo="Equipe alocada" descricao={`Custo diário de ${moeda(custoDiario)}.`} semPadding>
          {equipe.length ? (
            <ul className="divide-y divide-borda">
              {equipe.slice(0, 8).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm text-texto">{a.funcionario.nome}</p>
                    <p className="text-xs text-texto-fraco">
                      {a.funcionario.funcao} · {a.funcionario.tipoVinculo.toLowerCase()}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs tabular-nums text-texto-suave">
                    {moeda(a.funcionario.custoDiario)}/dia
                  </span>
                </li>
              ))}
              {equipe.length > 8 && (
                <li className="px-5 py-2.5 text-xs text-texto-fraco">
                  + {equipe.length - 8} outros alocados
                </li>
              )}
            </ul>
          ) : (
            <Vazio titulo="Nenhum funcionário alocado." />
          )}
        </Cartao>

        <Cartao titulo="Estoque do canteiro" descricao="Maiores saldos em obra." semPadding>
          {estoque.length ? (
            <ul className="divide-y divide-borda">
              {estoque.map((s) => {
                const critico = s.material.estoqueMinimo > 0 && s.quantidade < s.material.estoqueMinimo;
                return (
                  <li key={s.id} className="px-5 py-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm text-texto">{s.material.descricao}</p>
                        <p className="text-xs text-texto-fraco">
                          <Package className="mr-1 inline size-3" />
                          {s.localArmazenamento ?? "Sem local definido"}
                        </p>
                      </div>
                      <span
                        className="shrink-0 text-sm tabular-nums"
                        style={{ color: critico ? "var(--perigo)" : undefined }}
                      >
                        {numero(s.quantidade)} {s.material.unidade}
                      </span>
                    </div>
                    {s.material.estoqueMinimo > 0 && (
                      <Barra
                        className="mt-2"
                        valor={(s.quantidade / s.material.estoqueMinimo) * 100}
                        tom={critico ? "perigo" : "sucesso"}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <Vazio titulo="Sem saldo de materiais em obra." />
          )}
        </Cartao>

        <Cartao titulo="Documentos" semPadding>
          {documentos.length ? (
            <ul className="divide-y divide-borda">
              {documentos.map((d) => (
                <li key={d.id} className="flex items-center gap-3 px-5 py-2.5">
                  <FileText className="size-4 shrink-0 text-texto-fraco" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-texto">{d.nome}</p>
                    <p className="text-xs text-texto-fraco">
                      v{d.versao} · {numero(Math.round(d.tamanhoKb / 1024))} MB · {data(d.criadoEm)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Vazio titulo="Nenhum documento anexado." />
          )}
        </Cartao>
      </div>
    </div>
  );
}
