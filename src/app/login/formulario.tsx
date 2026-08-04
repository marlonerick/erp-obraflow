"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, LogIn } from "lucide-react";
import { entrar, type EstadoLogin } from "@/app/actions/auth";

function BotaoEntrar() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-primario w-full" disabled={pending}>
      <LogIn className="size-4" />
      {pending ? "Entrando..." : "Entrar"}
    </button>
  );
}

export function FormularioLogin() {
  const [estado, acao] = useActionState<EstadoLogin, FormData>(entrar, {});

  return (
    <form action={acao} className="space-y-4">
      <div>
        <label htmlFor="email" className="rotulo">
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue="admin@obraflow.com.br"
          className="campo"
          placeholder="voce@construtora.com.br"
        />
      </div>

      <div>
        <label htmlFor="senha" className="rotulo">
          Senha
        </label>
        <input
          id="senha"
          name="senha"
          type="password"
          autoComplete="current-password"
          required
          defaultValue="obraflow123"
          className="campo"
          placeholder="••••••••"
        />
      </div>

      {estado.erro && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-lg px-3 py-2 text-sm"
          style={{ color: "var(--perigo)", background: "var(--perigo-fundo)" }}
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {estado.erro}
        </p>
      )}

      <BotaoEntrar />
    </form>
  );
}
