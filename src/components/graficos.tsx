"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CATEGORIAS_LANCAMENTO } from "@/lib/domain";
import { mesAno, moeda, moedaCompacta, percentual } from "@/lib/format";

/**
 * Regras seguidas por todos os gráficos daqui:
 *  • um único eixo de valores — nunca dois eixos Y;
 *  • cores de série em ordem fixa (--serie-1..3), nunca cicladas;
 *  • legenda sempre presente quando há 2+ séries;
 *  • rótulo/valor em cor de texto, nunca na cor da série;
 *  • toda página que usa gráfico também mostra a tabela dos mesmos dados.
 */

const EIXO = { fontSize: 11, fill: "var(--texto-fraco)" } as const;

type LinhaTooltip = { nome: string; valor: string; cor?: string };

function CartaoTooltip({ titulo, linhas }: { titulo: string; linhas: LinhaTooltip[] }) {
  return (
    <div
      className="rounded-lg border border-borda bg-superficie px-3 py-2 text-xs"
      style={{ boxShadow: "var(--sombra-md)" }}
    >
      <p className="mb-1.5 font-medium text-texto">{titulo}</p>
      <ul className="space-y-1">
        {linhas.map((l) => (
          <li key={l.nome} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-texto-suave">
              {l.cor && (
                <span className="size-2 rounded-[2px]" style={{ background: l.cor }} aria-hidden />
              )}
              {l.nome}
            </span>
            <span className="font-medium tabular-nums text-texto">{l.valor}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function legendaFormatada(value: string) {
  return <span className="text-xs text-texto-suave">{value}</span>;
}

// ── Orçado × realizado por categoria ─────────────────────────

export type LinhaComparativo = {
  categoria: string;
  orcado: number;
  realizado: number;
};

export function GraficoOrcadoRealizado({ dados }: { dados: LinhaComparativo[] }) {
  const preparado = dados.map((d) => ({ ...d, rotulo: CATEGORIAS_LANCAMENTO.label(d.categoria) }));

  return (
    <ResponsiveContainer width="100%" height={Math.max(200, preparado.length * 52 + 40)}>
      <BarChart
        data={preparado}
        layout="vertical"
        margin={{ top: 4, right: 16, bottom: 4, left: 4 }}
        barGap={2}
      >
        <CartesianGrid horizontal={false} stroke="var(--grade)" />
        <XAxis
          type="number"
          tick={EIXO}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v: number) => moedaCompacta(v)}
        />
        <YAxis
          type="category"
          dataKey="rotulo"
          tick={EIXO}
          tickLine={false}
          axisLine={false}
          width={110}
        />
        <Tooltip
          cursor={{ fill: "var(--superficie-3)" }}
          content={({ active, payload, label }) =>
            active && payload?.length ? (
              <CartaoTooltip
                titulo={String(label)}
                linhas={payload.map((p) => ({
                  nome: String(p.name),
                  valor: moeda(Number(p.value)),
                  cor: String(p.color),
                }))}
              />
            ) : null
          }
        />
        <Legend formatter={legendaFormatada} iconType="square" iconSize={9} />
        <Bar dataKey="orcado" name="Orçado" fill="var(--serie-1)" radius={[0, 4, 4, 0]} />
        <Bar dataKey="realizado" name="Realizado" fill="var(--serie-2)" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

// ── Fluxo de caixa mensal ────────────────────────────────────

export type LinhaFluxo = {
  mes: string;
  entradas: number;
  saidas: number;
  acumulado: number;
};

export function GraficoFluxoCaixa({ dados }: { dados: LinhaFluxo[] }) {
  const preparado = dados.map((d) => ({ ...d, rotulo: mesAno(`${d.mes}-01`) }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <ComposedChart data={preparado} margin={{ top: 8, right: 8, bottom: 4, left: 4 }} barGap={2}>
        <CartesianGrid vertical={false} stroke="var(--grade)" />
        <XAxis dataKey="rotulo" tick={EIXO} tickLine={false} axisLine={false} />
        <YAxis
          tick={EIXO}
          tickLine={false}
          axisLine={false}
          width={62}
          tickFormatter={(v: number) => moedaCompacta(v)}
        />
        <ReferenceLine y={0} stroke="var(--borda-forte)" />
        <Tooltip
          cursor={{ fill: "var(--superficie-3)" }}
          content={({ active, payload, label }) =>
            active && payload?.length ? (
              <CartaoTooltip
                titulo={String(label)}
                linhas={payload.map((p) => ({
                  nome: String(p.name),
                  valor: moeda(Number(p.value)),
                  cor: String(p.color ?? p.stroke),
                }))}
              />
            ) : null
          }
        />
        <Legend formatter={legendaFormatada} iconType="square" iconSize={9} />
        <Bar dataKey="entradas" name="Recebimentos" fill="var(--serie-1)" radius={[4, 4, 0, 0]} />
        <Bar dataKey="saidas" name="Desembolsos" fill="var(--serie-2)" radius={[4, 4, 0, 0]} />
        <Line
          type="monotone"
          dataKey="acumulado"
          name="Saldo acumulado"
          stroke="var(--serie-3)"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--superficie)" }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

// ── Curva S ──────────────────────────────────────────────────

export type PontoCurvaS = {
  rotulo: string;
  previsto: number;
  fisico: number;
  financeiro: number;
};

export function GraficoCurvaS({ dados }: { dados: PontoCurvaS[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={dados} margin={{ top: 8, right: 12, bottom: 4, left: 4 }}>
        <CartesianGrid vertical={false} stroke="var(--grade)" />
        <XAxis dataKey="rotulo" tick={EIXO} tickLine={false} axisLine={false} />
        <YAxis
          tick={EIXO}
          tickLine={false}
          axisLine={false}
          width={44}
          domain={[0, 100]}
          tickFormatter={(v: number) => `${v}%`}
        />
        <Tooltip
          cursor={{ stroke: "var(--borda-forte)", strokeWidth: 1 }}
          content={({ active, payload, label }) =>
            active && payload?.length ? (
              <CartaoTooltip
                titulo={`Medição ${String(label).replace("M", "nº ")}`}
                linhas={payload.map((p) => ({
                  nome: String(p.name),
                  valor: percentual(Number(p.value)),
                  cor: String(p.stroke),
                }))}
              />
            ) : null
          }
        />
        <Legend formatter={legendaFormatada} iconType="plainline" iconSize={14} />
        <Line
          type="monotone"
          dataKey="previsto"
          name="Previsto"
          stroke="var(--serie-3)"
          strokeWidth={2}
          strokeDasharray="5 4"
          dot={false}
        />
        <Line
          type="monotone"
          dataKey="fisico"
          name="Avanço físico"
          stroke="var(--serie-1)"
          strokeWidth={2}
          dot={{ r: 3, strokeWidth: 0 }}
          activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--superficie)" }}
        />
        <Line
          type="monotone"
          dataKey="financeiro"
          name="Avanço financeiro"
          stroke="var(--serie-2)"
          strokeWidth={2}
          dot={{ r: 3, strokeWidth: 0 }}
          activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--superficie)" }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

// ── Avanço por obra (barra única, cor por status) ────────────

export type LinhaAvanco = {
  obra: string;
  avanco: number;
  previsto: number;
  atrasada: boolean;
};

export function GraficoAvancoObras({ dados }: { dados: LinhaAvanco[] }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(180, dados.length * 46 + 40)}>
      <BarChart
        data={dados}
        layout="vertical"
        margin={{ top: 4, right: 28, bottom: 4, left: 4 }}
        barGap={2}
      >
        <CartesianGrid horizontal={false} stroke="var(--grade)" />
        <XAxis
          type="number"
          domain={[0, 100]}
          tick={EIXO}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v: number) => `${v}%`}
        />
        <YAxis type="category" dataKey="obra" tick={EIXO} tickLine={false} axisLine={false} width={132} />
        <Tooltip
          cursor={{ fill: "var(--superficie-3)" }}
          content={({ active, payload, label }) =>
            active && payload?.length ? (
              <CartaoTooltip
                titulo={String(label)}
                linhas={[
                  { nome: "Executado", valor: percentual(Number(payload[0]?.payload.avanco)) },
                  { nome: "Previsto", valor: percentual(Number(payload[0]?.payload.previsto)) },
                ]}
              />
            ) : null
          }
        />
        <Bar dataKey="avanco" name="Avanço físico" radius={[0, 4, 4, 0]} barSize={14}>
          {dados.map((d) => (
            <Cell key={d.obra} fill={d.atrasada ? "var(--perigo)" : "var(--serie-1)"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
