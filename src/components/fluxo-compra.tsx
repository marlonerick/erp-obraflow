import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { FLUXO_COMPRA, STATUS_SOLICITACAO, type StatusSolicitacao } from "@/lib/domain";

/** Timeline horizontal do workflow de suprimentos. */
export function FluxoCompra({ status }: { status: StatusSolicitacao }) {
  const encerrada = status === "CANCELADA" || status === "REPROVADA";
  const indiceAtual = FLUXO_COMPRA.indexOf(status);

  if (encerrada) {
    return (
      <p className="text-xs" style={{ color: "var(--perigo)" }}>
        Fluxo interrompido — {STATUS_SOLICITACAO.label(status).toLowerCase()}.
      </p>
    );
  }

  return (
    <ol className="flex flex-wrap items-center gap-x-1 gap-y-2">
      {FLUXO_COMPRA.map((etapa, i) => {
        const concluida = i < indiceAtual;
        const atual = i === indiceAtual;
        return (
          <li key={etapa} className="flex items-center gap-1">
            <span
              className={cn(
                "flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[0.7rem] whitespace-nowrap",
                atual && "font-medium",
              )}
              style={{
                color: concluida
                  ? "var(--sucesso)"
                  : atual
                    ? "var(--acento-forte)"
                    : "var(--texto-fraco)",
                background: concluida
                  ? "var(--sucesso-fundo)"
                  : atual
                    ? "var(--acento-suave)"
                    : "var(--superficie-3)",
              }}
            >
              {concluida && <Check className="size-3" />}
              {STATUS_SOLICITACAO.label(etapa)}
            </span>
            {i < FLUXO_COMPRA.length - 1 && (
              <span
                aria-hidden
                className="h-px w-3"
                style={{ background: concluida ? "var(--sucesso)" : "var(--borda-forte)" }}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
