"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { excluirObra } from "@/app/actions/obras";

/**
 * Exclusão em duas etapas: o usuário precisa digitar o código da obra.
 * A remoção é em cascata (cronograma, orçamento, compras, financeiro).
 */
export function ExcluirObra({ obraId, nome }: { obraId: string; nome: string }) {
  const [confirmando, setConfirmando] = useState(false);
  const [texto, setTexto] = useState("");
  const [pendente, iniciar] = useTransition();

  return (
    <section
      className="mt-8 rounded-xl border p-5"
      style={{ borderColor: "var(--perigo)", background: "var(--perigo-fundo)" }}
    >
      <h2 className="text-sm font-semibold" style={{ color: "var(--perigo)" }}>
        Excluir obra
      </h2>
      <p className="mt-1 text-xs text-texto-suave">
        Remove permanentemente o cronograma, o orçamento, as compras, o estoque, os diários, as
        medições e os lançamentos financeiros desta obra.
      </p>

      {!confirmando ? (
        <button
          type="button"
          className="btn btn-perigo btn-sm mt-3"
          onClick={() => setConfirmando(true)}
        >
          <Trash2 className="size-3.5" />
          Excluir obra
        </button>
      ) : (
        <div className="mt-3 space-y-2">
          <label htmlFor="confirmacao" className="rotulo">
            Digite <strong className="text-texto">{nome}</strong> para confirmar
          </label>
          <input
            id="confirmacao"
            className="campo"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            autoComplete="off"
          />
          <div className="flex gap-2">
            <button
              type="button"
              className="btn btn-perigo btn-sm"
              disabled={texto !== nome || pendente}
              onClick={() => iniciar(() => void excluirObra(obraId))}
            >
              {pendente ? "Excluindo..." : "Confirmar exclusão"}
            </button>
            <button
              type="button"
              className="btn btn-secundario btn-sm"
              onClick={() => {
                setConfirmando(false);
                setTexto("");
              }}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
