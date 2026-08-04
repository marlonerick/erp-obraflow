import { cn } from "@/lib/cn";
import { data, mesAno } from "@/lib/format";

export type BarraGantt = {
  id: string;
  codigo: string;
  nome: string;
  nivel: number;
  inicio: Date;
  fim: Date;
  percentual: number;
  atrasada: boolean;
};

/**
 * Gantt em CSS puro: coluna fixa com a EAP à esquerda e as barras posicionadas
 * por porcentagem sobre a linha do tempo da obra. Sem canvas nem biblioteca —
 * imprime e escala bem.
 */
export function Gantt({ barras, hoje = new Date() }: { barras: BarraGantt[]; hoje?: Date }) {
  if (!barras.length) return null;

  const t0 = Math.min(...barras.map((b) => b.inicio.getTime()));
  const t1 = Math.max(...barras.map((b) => b.fim.getTime()));
  const span = Math.max(1, t1 - t0);
  const pos = (t: number) => ((t - t0) / span) * 100;

  // marcas de mês para o cabeçalho
  const marcas: { rotulo: string; esquerda: number }[] = [];
  const cursor = new Date(t0);
  cursor.setUTCDate(1);
  cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  while (cursor.getTime() <= t1) {
    marcas.push({ rotulo: mesAno(cursor), esquerda: pos(cursor.getTime()) });
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  const passo = Math.ceil(marcas.length / 12) || 1;
  const visiveis = marcas.filter((_, i) => i % passo === 0);

  const posHoje = pos(hoje.getTime());
  const hojeVisivel = posHoje >= 0 && posHoje <= 100;

  return (
    <div className="rolagem-x">
      <div className="grid min-w-[56rem] grid-cols-[minmax(13rem,17rem)_1fr]">
        {/* Coluna da EAP */}
        <div className="border-r border-borda pr-3">
          <div className="h-7" />
          <ul>
            {barras.map((b) => (
              <li
                key={b.id}
                className={cn(
                  "flex h-8 items-center gap-2 truncate text-xs",
                  b.nivel === 0 ? "font-medium text-texto" : "text-texto-suave",
                )}
                style={{ paddingLeft: `${b.nivel * 0.85}rem` }}
              >
                <span className="shrink-0 font-mono text-[0.68rem] text-texto-fraco">
                  {b.codigo}
                </span>
                <span className="truncate">{b.nome}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Linha do tempo */}
        <div className="pl-3">
          <div className="relative h-7 border-b border-borda">
            {visiveis.map((m) => (
              <span
                key={`h-${m.rotulo}-${m.esquerda}`}
                className="absolute top-0.5 -translate-x-1/2 text-[0.68rem] whitespace-nowrap text-texto-fraco"
                style={{ left: `${m.esquerda}%` }}
              >
                {m.rotulo}
              </span>
            ))}
          </div>

          <div className="relative">
            {/* grade vertical + marcador de hoje */}
            <div aria-hidden className="pointer-events-none absolute inset-0">
              {visiveis.map((m) => (
                <span
                  key={`g-${m.rotulo}-${m.esquerda}`}
                  className="absolute top-0 bottom-0 w-px"
                  style={{ left: `${m.esquerda}%`, background: "var(--grade)" }}
                />
              ))}
              {hojeVisivel && (
                <span
                  className="absolute top-0 bottom-0 w-px"
                  style={{ left: `${posHoje}%`, background: "var(--acento)" }}
                />
              )}
            </div>

            <ul className="relative">
              {barras.map((b) => {
                const esquerda = pos(b.inicio.getTime());
                const largura = Math.max(0.6, pos(b.fim.getTime()) - esquerda);
                const macro = b.nivel === 0;
                return (
                  <li key={b.id} className="relative h-8">
                    <div
                      className={cn(
                        "absolute top-1/2 -translate-y-1/2 rounded",
                        macro ? "h-3.5" : "h-2.5",
                      )}
                      style={{
                        left: `${esquerda}%`,
                        width: `${largura}%`,
                        background: "var(--superficie-3)",
                        border: "1px solid var(--borda)",
                      }}
                      title={`${b.codigo} ${b.nome} — ${data(b.inicio)} a ${data(b.fim)} (${b.percentual.toFixed(0)}%)`}
                    >
                      <span
                        className="block h-full rounded-l"
                        style={{
                          width: `${Math.min(100, b.percentual)}%`,
                          background: b.atrasada
                            ? "var(--perigo)"
                            : macro
                              ? "var(--marca-clara)"
                              : "var(--serie-1)",
                          borderRadius: b.percentual >= 99 ? "0.25rem" : undefined,
                        }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>

      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.68rem] text-texto-fraco">
        {hojeVisivel && (
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-px" style={{ background: "var(--acento)" }} />
            hoje, {data(hoje)}
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block h-2 w-4 rounded-sm"
            style={{ background: "var(--marca-clara)" }}
          />
          macroetapa
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block h-2 w-4 rounded-sm"
            style={{ background: "var(--serie-1)" }}
          />
          etapa no prazo
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block h-2 w-4 rounded-sm"
            style={{ background: "var(--perigo)" }}
          />
          etapa atrasada
        </span>
      </p>
    </div>
  );
}
