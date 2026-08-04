"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";

/**
 * Filtros que vivem na URL: o estado da listagem é compartilhável e o
 * componente de página continua sendo server component.
 */
function useAtualizarQuery() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [, startTransition] = useTransition();

  return (mudancas: Record<string, string | null>) => {
    const novo = new URLSearchParams(params.toString());
    for (const [chave, valor] of Object.entries(mudancas)) {
      if (valor) novo.set(chave, valor);
      else novo.delete(chave);
    }
    startTransition(() => {
      router.replace(`${pathname}${novo.size ? `?${novo}` : ""}`, { scroll: false });
    });
  };
}

export function CampoBusca({
  placeholder = "Buscar...",
  parametro = "q",
}: {
  placeholder?: string;
  parametro?: string;
}) {
  const params = useSearchParams();
  const atualizar = useAtualizarQuery();
  const [valor, setValor] = useState(params.get(parametro) ?? "");

  // debounce simples para não disparar navegação a cada tecla
  useEffect(() => {
    const atual = params.get(parametro) ?? "";
    if (valor === atual) return;
    const t = setTimeout(() => atualizar({ [parametro]: valor || null }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor]);

  return (
    <div className="relative min-w-0 flex-1 sm:max-w-xs">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-texto-fraco" />
      <input
        type="search"
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="campo pl-9"
      />
    </div>
  );
}

export function SeletorFiltro({
  parametro,
  rotulo,
  opcoes,
}: {
  parametro: string;
  rotulo: string;
  opcoes: readonly { valor: string; label: string }[];
}) {
  const params = useSearchParams();
  const atualizar = useAtualizarQuery();
  const valor = params.get(parametro) ?? "";

  return (
    <select
      className="campo w-auto min-w-40"
      aria-label={rotulo}
      value={valor}
      onChange={(e) => atualizar({ [parametro]: e.target.value || null })}
    >
      <option value="">{rotulo}: todos</option>
      {opcoes.map((o) => (
        <option key={o.valor} value={o.valor}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function LimparFiltros({ parametros }: { parametros: string[] }) {
  const params = useSearchParams();
  const atualizar = useAtualizarQuery();
  const ativos = parametros.filter((p) => params.get(p));
  if (!ativos.length) return null;

  return (
    <button
      type="button"
      className="btn btn-fantasma btn-sm"
      onClick={() => atualizar(Object.fromEntries(parametros.map((p) => [p, null])))}
    >
      <X className="size-3.5" />
      Limpar filtros
    </button>
  );
}

export function BarraFiltros({ children }: { children: React.ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-center gap-2">{children}</div>;
}
