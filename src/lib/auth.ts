import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { compare } from "bcryptjs";
import { prisma } from "./prisma";
import { podeEditar } from "./domain";
import { COOKIE_SESSAO, assinarSessao, opcoesCookie, verificarSessao, type Sessao } from "./session";

/** Valida credenciais e devolve a sessão, ou null. */
export async function autenticar(email: string, senha: string): Promise<Sessao | null> {
  const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!user || !user.ativo) return null;
  if (!(await compare(senha, user.senhaHash))) return null;

  return {
    sub: user.id,
    nome: user.nome,
    email: user.email,
    perfil: user.perfil,
    cargo: user.cargo,
  };
}

export async function abrirSessao(sessao: Sessao) {
  const jar = await cookies();
  jar.set(COOKIE_SESSAO, await assinarSessao(sessao), opcoesCookie);
}

export async function encerrarSessao() {
  const jar = await cookies();
  jar.delete(COOKIE_SESSAO);
}

/** Sessão atual, ou null se não autenticado. */
export async function sessaoAtual(): Promise<Sessao | null> {
  const jar = await cookies();
  return verificarSessao(jar.get(COOKIE_SESSAO)?.value);
}

/** Igual a `sessaoAtual`, mas redireciona para o login quando não houver sessão. */
export async function exigirSessao(): Promise<Sessao> {
  const sessao = await sessaoAtual();
  if (!sessao) redirect("/login");
  return sessao;
}

/** Barra server actions de quem não tem permissão de escrita no módulo. */
export async function exigirPermissao(modulo: string): Promise<Sessao> {
  const sessao = await exigirSessao();
  if (!podeEditar(sessao.perfil, modulo)) {
    throw new Error(`Seu perfil (${sessao.perfil}) não tem permissão para alterar ${modulo}.`);
  }
  return sessao;
}
