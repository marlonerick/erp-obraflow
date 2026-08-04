import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { Tom } from "@/lib/domain";
import { percentual } from "@/lib/format";

// ── Cartão ───────────────────────────────────────────────────

export function Cartao({
  titulo,
  descricao,
  acoes,
  children,
  className,
  semPadding,
}: {
  titulo?: ReactNode;
  descricao?: ReactNode;
  acoes?: ReactNode;
  children: ReactNode;
  className?: string;
  semPadding?: boolean;
}) {
  return (
    <section className={cn("cartao", className)}>
      {(titulo || acoes) && (
        <header className="cartao-cabecalho">
          <div className="min-w-0">
            {titulo && <h2 className="cartao-titulo">{titulo}</h2>}
            {descricao && <p className="mt-0.5 text-xs text-texto-suave">{descricao}</p>}
          </div>
          {acoes && <div className="flex shrink-0 items-center gap-2">{acoes}</div>}
        </header>
      )}
      <div className={semPadding ? "" : "p-5"}>{children}</div>
    </section>
  );
}

// ── Badge ────────────────────────────────────────────────────

export function Badge({
  tom = "neutro",
  children,
  className,
}: {
  tom?: Tom;
  children: ReactNode;
  className?: string;
}) {
  return <span className={cn("badge", `badge-${tom}`, className)}>{children}</span>;
}

/** Badge alimentado por um catálogo de domínio (STATUS_OBRA, CATEGORIAS, ...). */
export function BadgeDominio({
  catalogo,
  valor,
  className,
}: {
  catalogo: { label: (v: string) => string; tom: (v: string) => Tom };
  valor: string;
  className?: string;
}) {
  return (
    <Badge tom={catalogo.tom(valor)} className={className}>
      {catalogo.label(valor)}
    </Badge>
  );
}

// ── Barra de progresso ───────────────────────────────────────

const CORES_BARRA: Record<Tom, string> = {
  neutro: "var(--neutro)",
  info: "var(--info)",
  sucesso: "var(--sucesso)",
  alerta: "var(--alerta)",
  perigo: "var(--perigo)",
  destaque: "var(--destaque)",
};

export function Barra({
  valor,
  tom = "info",
  className,
}: {
  valor: number;
  tom?: Tom;
  className?: string;
}) {
  const v = Math.max(0, Math.min(100, valor || 0));
  return (
    <div
      className={cn("barra", className)}
      role="progressbar"
      aria-valuenow={Math.round(v)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span style={{ width: `${v}%`, background: CORES_BARRA[tom] }} />
    </div>
  );
}

/** Barra + rótulo percentual, usado nas listagens de etapas. */
export function BarraComRotulo({ valor, tom }: { valor: number; tom?: Tom }) {
  return (
    <div className="flex items-center gap-2.5">
      <Barra valor={valor} tom={tom} className="w-24" />
      <span className="w-11 shrink-0 text-right text-xs tabular-nums text-texto-suave">
        {percentual(valor, 0)}
      </span>
    </div>
  );
}

// ── Indicador (KPI) ──────────────────────────────────────────

export function Indicador({
  rotulo,
  valor,
  detalhe,
  tom,
  icone,
}: {
  rotulo: string;
  valor: ReactNode;
  detalhe?: ReactNode;
  tom?: Tom;
  icone?: ReactNode;
}) {
  return (
    <div className="cartao flex items-start justify-between gap-3 p-4">
      <div className="min-w-0">
        <p className="rotulo-secao">{rotulo}</p>
        <p className="mt-2 truncate text-2xl font-semibold tracking-tight tabular-nums text-texto">
          {valor}
        </p>
        {detalhe && <div className="mt-1.5 text-xs text-texto-suave">{detalhe}</div>}
      </div>
      {icone && (
        <span
          className="grid size-9 shrink-0 place-items-center rounded-lg"
          style={{
            color: tom ? CORES_BARRA[tom] : "var(--texto-suave)",
            background: "var(--superficie-3)",
          }}
        >
          {icone}
        </span>
      )}
    </div>
  );
}

// ── Cabeçalho de página ──────────────────────────────────────

export function CabecalhoPagina({
  titulo,
  descricao,
  acoes,
  children,
}: {
  titulo: ReactNode;
  descricao?: ReactNode;
  acoes?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-texto">{titulo}</h1>
          {descricao && <p className="mt-1 text-sm text-texto-suave">{descricao}</p>}
        </div>
        {acoes && <div className="flex shrink-0 flex-wrap items-center gap-2">{acoes}</div>}
      </div>
      {children}
    </div>
  );
}

// ── Estado vazio ─────────────────────────────────────────────

export function Vazio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="vazio">
      <p className="font-medium text-texto">{titulo}</p>
      {children && <p>{children}</p>}
    </div>
  );
}

// ── Linha rótulo/valor ───────────────────────────────────────

export function Campo({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="rotulo-secao">{rotulo}</dt>
      <dd className="mt-1 text-sm text-texto">{children}</dd>
    </div>
  );
}
