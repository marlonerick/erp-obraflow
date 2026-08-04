import { SignJWT, jwtVerify } from "jose";

/**
 * Sessão em JWT assinado (HS256) guardado num cookie httpOnly.
 * Este arquivo não importa Prisma nem bcrypt de propósito: ele roda
 * também no runtime edge, usado pelo proxy.ts.
 */

export type Sessao = {
  sub: string;
  nome: string;
  email: string;
  perfil: string;
  cargo: string;
};

export const COOKIE_SESSAO = "obraflow_session";
const DURACAO_SEGUNDOS = 60 * 60 * 8; // 8 horas — um turno de obra

function chave() {
  const segredo = process.env.AUTH_SECRET;
  if (!segredo) throw new Error("AUTH_SECRET não definido. Copie o .env.example para .env.");
  return new TextEncoder().encode(segredo);
}

export async function assinarSessao(sessao: Sessao) {
  return new SignJWT({ ...sessao })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(sessao.sub)
    .setIssuedAt()
    .setExpirationTime(`${DURACAO_SEGUNDOS}s`)
    .sign(chave());
}

export async function verificarSessao(token: string | undefined): Promise<Sessao | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, chave(), { algorithms: ["HS256"] });
    return {
      sub: String(payload.sub),
      nome: String(payload.nome),
      email: String(payload.email),
      perfil: String(payload.perfil),
      cargo: String(payload.cargo),
    };
  } catch {
    return null;
  }
}

export const opcoesCookie = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: DURACAO_SEGUNDOS,
};
