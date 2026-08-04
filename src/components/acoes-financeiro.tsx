"use client";

import { useState, useTransition } from "react";
import { Ban, CheckCircle2, Undo2 } from "lucide-react";
import {
  cancelarLancamento,
  estornarLancamento,
  liquidarLancamento,
} from "@/app/actions/financeiro";

export function AcoesLancamento({
  lancamentoId,
  status,
  editavel,
}: {
  lancamentoId: string;
  status: string;
  editavel: boolean;
}) {
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  if (!editavel) return null;

  const executar = (fn: () => Promise<void>) =>
    iniciar(async () => {
      setErro(null);
      try {
        await fn();
      } catch (e) {
        setErro(e instanceof Error ? e.message : "Falha ao atualizar o título.");
      }
    });

  return (
    <div className="flex items-center justify-end gap-1">
      {status === "PAGO" ? (
        <button
          type="button"
          title="Estornar baixa"
          aria-label="Estornar baixa"
          className="btn btn-fantasma btn-sm"
          disabled={pendente}
          onClick={() => executar(() => estornarLancamento(lancamentoId))}
        >
          <Undo2 className="size-3.5" />
        </button>
      ) : status !== "CANCELADO" ? (
        <>
          <button
            type="button"
            className="btn btn-secundario btn-sm"
            disabled={pendente}
            onClick={() => executar(() => liquidarLancamento(lancamentoId))}
          >
            <CheckCircle2 className="size-3.5" />
            Baixar
          </button>
          <button
            type="button"
            title="Cancelar título"
            aria-label="Cancelar título"
            className="btn btn-fantasma btn-sm"
            disabled={pendente}
            onClick={() => executar(() => cancelarLancamento(lancamentoId))}
          >
            <Ban className="size-3.5" />
          </button>
        </>
      ) : null}
      {erro && (
        <span className="text-xs" role="alert" style={{ color: "var(--perigo)" }}>
          {erro}
        </span>
      )}
    </div>
  );
}
