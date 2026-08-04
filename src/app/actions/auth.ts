"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { abrirSessao, autenticar, encerrarSessao } from "@/lib/auth";

const esquema = z.object({
  email: z.string().email("Informe um e-mail válido."),
  senha: z.string().min(1, "Informe a senha."),
});

export type EstadoLogin = { erro?: string };

export async function entrar(_estado: EstadoLogin, dados: FormData): Promise<EstadoLogin> {
  const parsed = esquema.safeParse({
    email: dados.get("email"),
    senha: dados.get("senha"),
  });
  if (!parsed.success) {
    return { erro: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const sessao = await autenticar(parsed.data.email, parsed.data.senha);
  if (!sessao) return { erro: "E-mail ou senha incorretos." };

  await abrirSessao(sessao);
  redirect("/");
}

export async function sair() {
  await encerrarSessao();
  redirect("/login");
}
