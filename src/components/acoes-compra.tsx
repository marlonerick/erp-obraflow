"use client";

import { useState, useTransition } from "react";
import { Check, FileOutput, PackageCheck, Send, Undo2, X } from "lucide-react";
import {
  aprovarSolicitacao,
  cancelarSolicitacao,
  emitirPedido,
  enviarParaAprovacao,
  iniciarCotacao,
  reabrirSolicitacao,
  registrarRecebimento,
  reprovarSolicitacao,
} from "@/app/actions/compras";
import type { StatusSolicitacao } from "@/lib/domain";

function useAcao() {
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  const executar = (fn: () => Promise<void>) =>
    iniciar(async () => {
      setErro(null);
      try {
        await fn();
      } catch (e) {
        setErro(e instanceof Error ? e.message : "Não foi possível concluir a ação.");
      }
    });

  return { pendente, erro, executar };
}

function Erro({ mensagem }: { mensagem: string | null }) {
  if (!mensagem) return null;
  return (
    <p className="mt-2 text-xs" role="alert" style={{ color: "var(--perigo)" }}>
      {mensagem}
    </p>
  );
}

/** Botões disponíveis conforme o estágio atual da solicitação. */
export function AcoesSolicitacao({
  solicitacaoId,
  status,
  editavel,
}: {
  solicitacaoId: string;
  status: StatusSolicitacao;
  editavel: boolean;
}) {
  const { pendente, erro, executar } = useAcao();
  const [recusando, setRecusando] = useState(false);

  if (!editavel) {
    return (
      <p className="text-xs text-texto-fraco">
        Seu perfil acompanha o fluxo, mas não movimenta solicitações.
      </p>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {status === "RASCUNHO" && (
          <button
            type="button"
            className="btn btn-primario btn-sm"
            disabled={pendente}
            onClick={() => executar(() => enviarParaAprovacao(solicitacaoId))}
          >
            <Send className="size-3.5" />
            Enviar para aprovação
          </button>
        )}

        {status === "AGUARDANDO_APROVACAO" && (
          <>
            <button
              type="button"
              className="btn btn-primario btn-sm"
              disabled={pendente}
              onClick={() => executar(() => aprovarSolicitacao(solicitacaoId))}
            >
              <Check className="size-3.5" />
              Aprovar
            </button>
            <button
              type="button"
              className="btn btn-secundario btn-sm"
              disabled={pendente}
              onClick={() => setRecusando((v) => !v)}
            >
              <X className="size-3.5" />
              Reprovar
            </button>
          </>
        )}

        {status === "APROVADA" && (
          <button
            type="button"
            className="btn btn-primario btn-sm"
            disabled={pendente}
            onClick={() => executar(() => iniciarCotacao(solicitacaoId))}
          >
            <Send className="size-3.5" />
            Abrir cotação
          </button>
        )}

        {status === "REPROVADA" && (
          <button
            type="button"
            className="btn btn-secundario btn-sm"
            disabled={pendente}
            onClick={() => executar(() => reabrirSolicitacao(solicitacaoId))}
          >
            <Undo2 className="size-3.5" />
            Voltar para rascunho
          </button>
        )}

        {["RASCUNHO", "AGUARDANDO_APROVACAO", "APROVADA", "EM_COTACAO"].includes(status) && (
          <button
            type="button"
            className="btn btn-fantasma btn-sm"
            disabled={pendente}
            onClick={() => executar(() => cancelarSolicitacao(solicitacaoId))}
          >
            Cancelar solicitação
          </button>
        )}

        {status === "EM_COTACAO" && (
          <p className="text-xs text-texto-suave">
            Selecione a proposta vencedora abaixo para emitir o pedido.
          </p>
        )}
      </div>

      {recusando && (
        <form
          action={(dados) => executar(() => reprovarSolicitacao(solicitacaoId, dados))}
          className="mt-3 flex flex-wrap items-end gap-2"
        >
          <div className="min-w-0 flex-1">
            <label htmlFor={`motivo-${solicitacaoId}`} className="rotulo">
              Motivo da reprovação
            </label>
            <input
              id={`motivo-${solicitacaoId}`}
              name="motivo"
              className="campo"
              placeholder="Quantidade acima da necessidade da etapa."
            />
          </div>
          <button type="submit" className="btn btn-perigo btn-sm" disabled={pendente}>
            Confirmar reprovação
          </button>
        </form>
      )}

      <Erro mensagem={erro} />
    </div>
  );
}

export function BotaoEmitirPedido({
  cotacaoId,
  editavel,
}: {
  cotacaoId: string;
  editavel: boolean;
}) {
  const { pendente, erro, executar } = useAcao();
  if (!editavel) return null;

  return (
    <>
      <button
        type="button"
        className="btn btn-primario btn-sm"
        disabled={pendente}
        onClick={() => executar(() => emitirPedido(cotacaoId))}
      >
        <FileOutput className="size-3.5" />
        {pendente ? "Emitindo..." : "Emitir pedido"}
      </button>
      <Erro mensagem={erro} />
    </>
  );
}

export function BotaoReceber({ pedidoId, editavel }: { pedidoId: string; editavel: boolean }) {
  const { pendente, erro, executar } = useAcao();
  if (!editavel) return null;

  return (
    <>
      <button
        type="button"
        className="btn btn-secundario btn-sm"
        disabled={pendente}
        onClick={() => executar(() => registrarRecebimento(pedidoId))}
      >
        <PackageCheck className="size-3.5" />
        {pendente ? "Registrando..." : "Registrar recebimento"}
      </button>
      <Erro mensagem={erro} />
    </>
  );
}
