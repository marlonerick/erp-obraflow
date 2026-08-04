import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { sessaoAtual } from "@/lib/auth";
import { podeEditar } from "@/lib/domain";
import { data, diasEntre, numero, percentual } from "@/lib/format";
import { Badge, CabecalhoPagina, Cartao, Indicador, Vazio } from "@/components/ui";
import { Gantt, type BarraGantt } from "@/components/gantt";
import { ProgressoEditavel } from "@/components/progresso-editavel";

export const metadata = { title: "Cronograma" };

/** Avanço esperado da etapa hoje, pela régua do próprio intervalo. */
function previsto(inicio: Date, fim: Date, hoje: Date) {
  const total = fim.getTime() - inicio.getTime();
  if (total <= 0) return hoje >= fim ? 100 : 0;
  return Math.max(0, Math.min(100, ((hoje.getTime() - inicio.getTime()) / total) * 100));
}

export default async function PaginaCronograma({ params }: PageProps<"/obras/[id]/cronograma">) {
  const { id } = await params;

  const [obra, etapas, dependencias, sessao] = await Promise.all([
    prisma.obra.findUnique({ where: { id }, select: { nome: true, status: true } }),
    prisma.etapa.findMany({
      where: { obraId: id },
      orderBy: { ordem: "asc" },
      include: { responsavel: { select: { nome: true } } },
    }),
    prisma.dependenciaEtapa.findMany({
      where: { sucessora: { obraId: id } },
      include: { predecessora: { select: { codigo: true, nome: true } } },
    }),
    sessaoAtual(),
  ]);

  if (!obra) notFound();

  const hoje = new Date();
  const editavel = podeEditar(sessao?.perfil ?? "", "cronograma");
  const predecessorasPorEtapa = new Map<string, string[]>();
  for (const d of dependencias) {
    const atual = predecessorasPorEtapa.get(d.sucessoraId) ?? [];
    atual.push(d.predecessora.codigo);
    predecessorasPorEtapa.set(d.sucessoraId, atual);
  }

  const linhas = etapas.map((e) => {
    const esperado = previsto(e.dataInicio, e.dataFim, hoje);
    const desvio = e.percentualConcluido - esperado;
    return {
      ...e,
      nivel: e.codigo.split(".").length - 1,
      duracao: diasEntre(e.dataInicio, e.dataFim),
      esperado,
      desvio,
      atrasada: obra.status !== "CONCLUIDA" && desvio < -5 && e.percentualConcluido < 100,
      concluida: e.percentualConcluido >= 99.5,
      predecessoras: predecessorasPorEtapa.get(e.id) ?? [],
    };
  });

  const folhas = linhas.filter((l) => l.nivel > 0);
  const pesoTotal = folhas.reduce((s, l) => s + l.pesoFinanceiro, 0) || 1;
  const avanco = folhas.reduce((s, l) => s + l.pesoFinanceiro * l.percentualConcluido, 0) / pesoTotal;
  const avancoPrevisto = folhas.reduce((s, l) => s + l.pesoFinanceiro * l.esperado, 0) / pesoTotal;
  const atrasadas = folhas.filter((l) => l.atrasada);
  const concluidas = folhas.filter((l) => l.concluida);
  const criticas = [...atrasadas].sort((a, b) => a.desvio - b.desvio).slice(0, 5);

  const barras: BarraGantt[] = linhas.map((l) => ({
    id: l.id,
    codigo: l.codigo,
    nome: l.nome,
    nivel: l.nivel,
    inicio: l.dataInicio,
    fim: l.dataFim,
    percentual: l.percentualConcluido,
    atrasada: l.atrasada,
  }));

  return (
    <>
      <CabecalhoPagina
        titulo="Cronograma físico"
        descricao="Estrutura Analítica do Projeto (EAP) com datas, dependências e avanço medido por peso financeiro."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador
          rotulo="Avanço físico"
          valor={percentual(avanco)}
          detalhe={`Previsto ${percentual(avancoPrevisto)}`}
          tom={avanco - avancoPrevisto < -5 ? "perigo" : "info"}
        />
        <Indicador
          rotulo="Desvio de cronograma"
          valor={`${avanco - avancoPrevisto >= 0 ? "+" : ""}${percentual(avanco - avancoPrevisto)}`}
          detalhe={avanco - avancoPrevisto >= 0 ? "Dentro ou à frente do plano" : "Atrás do plano"}
          tom={avanco - avancoPrevisto < -5 ? "perigo" : "sucesso"}
        />
        <Indicador
          rotulo="Etapas concluídas"
          valor={`${numero(concluidas.length)}/${numero(folhas.length)}`}
          detalhe={`${numero(atrasadas.length)} atrasada${atrasadas.length === 1 ? "" : "s"}`}
          tom="sucesso"
        />
        <Indicador
          rotulo="Macroetapas"
          valor={numero(linhas.filter((l) => l.nivel === 0).length)}
          detalhe="Níveis 1 da EAP"
          tom="destaque"
        />
      </div>

      {criticas.length > 0 && (
        <div className="mt-4 rounded-xl border p-4" style={{ borderColor: "var(--perigo)" }}>
          <h2 className="text-sm font-semibold" style={{ color: "var(--perigo)" }}>
            Etapas críticas
          </h2>
          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
            {criticas.map((l) => (
              <li key={l.id} className="flex items-center gap-2 text-xs text-texto-suave">
                <span className="font-mono text-texto-fraco">{l.codigo}</span>
                <span className="min-w-0 flex-1 truncate text-texto">{l.nome}</span>
                <span className="shrink-0 tabular-nums" style={{ color: "var(--perigo)" }}>
                  {percentual(l.desvio, 0)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Cartao
        className="mt-4"
        titulo="Diagrama de Gantt"
        descricao={`${obra.nome} — barra cheia representa o percentual executado de cada etapa.`}
      >
        <Gantt barras={barras} hoje={hoje} />
      </Cartao>

      <Cartao
        className="mt-4"
        titulo="Estrutura Analítica do Projeto"
        descricao={
          editavel
            ? "Edite o percentual concluído direto na linha — a macroetapa recalcula pela média ponderada."
            : "Seu perfil tem acesso somente de leitura ao cronograma."
        }
        semPadding
      >
        {linhas.length === 0 ? (
          <Vazio titulo="Cronograma não cadastrado para esta obra." />
        ) : (
          <div className="rolagem-x">
            <table className="tabela">
              <thead>
                <tr>
                  <th>EAP</th>
                  <th>Responsável</th>
                  <th className="num">Início</th>
                  <th className="num">Término</th>
                  <th className="num">Dur.</th>
                  <th className="num">Peso</th>
                  <th>Avanço</th>
                  <th className="num">Desvio</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((l) => (
                  <tr key={l.id} className={l.nivel === 0 ? "font-medium" : undefined}>
                    <td style={{ paddingLeft: `${1 + l.nivel * 1.5}rem` }}>
                      <span className="mr-2 font-mono text-xs text-texto-fraco">{l.codigo}</span>
                      <span className={l.nivel === 0 ? "text-texto" : "text-texto-suave"}>
                        {l.nome}
                      </span>
                      {l.predecessoras.length > 0 && (
                        <span className="ml-2 text-[0.68rem] text-texto-fraco">
                          ← {l.predecessoras.join(", ")}
                        </span>
                      )}
                    </td>
                    <td className="text-xs text-texto-suave">{l.responsavel?.nome ?? "—"}</td>
                    <td className="num text-xs">{data(l.dataInicio)}</td>
                    <td className="num text-xs">{data(l.dataFim)}</td>
                    <td className="num text-xs text-texto-suave">{numero(l.duracao)} d</td>
                    <td className="num text-xs text-texto-suave">{percentual(l.pesoFinanceiro)}</td>
                    <td>
                      <ProgressoEditavel
                        etapaId={l.id}
                        valorInicial={l.percentualConcluido}
                        tom={l.atrasada ? "perigo" : l.concluida ? "sucesso" : "info"}
                        editavel={editavel && l.nivel > 0}
                      />
                    </td>
                    <td
                      className="num text-xs tabular-nums"
                      style={{ color: l.desvio < -5 ? "var(--perigo)" : undefined }}
                    >
                      {l.desvio >= 0 ? "+" : ""}
                      {percentual(l.desvio, 0)}
                    </td>
                    <td>
                      {l.concluida ? (
                        <Badge tom="sucesso">Concluída</Badge>
                      ) : l.atrasada ? (
                        <Badge tom="perigo">Atrasada</Badge>
                      ) : l.percentualConcluido > 0 ? (
                        <Badge tom="info">Em execução</Badge>
                      ) : (
                        <Badge tom="neutro">Não iniciada</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Cartao>
    </>
  );
}
