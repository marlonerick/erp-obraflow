"use client";

import { useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { atualizarProgressoEtapa } from "@/app/actions/obras";
import { Barra } from "./ui";
import type { Tom } from "@/lib/domain";

/**
 * Percentual concluído editável direto na linha do cronograma.
 * Ao salvar, a server action recalcula a média ponderada da macroetapa.
 */
export function ProgressoEditavel({
  etapaId,
  valorInicial,
  tom,
  editavel,
}: {
  etapaId: string;
  valorInicial: number;
  tom: Tom;
  editavel: boolean;
}) {
  const [valor, setValor] = useState(valorInicial);
  const [salvo, setSalvo] = useState(false);
  const [pendente, iniciar] = useTransition();

  if (!editavel) {
    return (
      <div className="flex items-center gap-2.5">
        <Barra valor={valorInicial} tom={tom} className="w-20" />
        <span className="w-10 text-right text-xs tabular-nums text-texto-suave">
          {valorInicial.toFixed(0)}%
        </span>
      </div>
    );
  }

  const salvar = (novo: number) => {
    const limitado = Math.max(0, Math.min(100, novo));
    setValor(limitado);
    if (limitado === valorInicial) return;
    iniciar(async () => {
      await atualizarProgressoEtapa(etapaId, limitado);
      setSalvo(true);
      setTimeout(() => setSalvo(false), 1800);
    });
  };

  return (
    <div className="flex items-center gap-2">
      <Barra valor={valor} tom={tom} className="w-16" />
      <input
        type="number"
        min={0}
        max={100}
        step={1}
        value={Math.round(valor)}
        aria-label="Percentual concluído"
        onChange={(e) => setValor(Number(e.target.value))}
        onBlur={(e) => salvar(Number(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        className="w-14 rounded-md border border-borda bg-superficie px-1.5 py-0.5 text-right text-xs tabular-nums text-texto outline-none focus:border-acento focus:ring-2 focus:ring-acento/25"
      />
      <span className="w-4 text-xs text-texto-fraco">
        {pendente ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : salvo ? (
          <Check className="size-3.5" style={{ color: "var(--sucesso)" }} />
        ) : (
          "%"
        )}
      </span>
    </div>
  );
}
