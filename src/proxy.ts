import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESSAO, verificarSessao } from "@/lib/session";

/**
 * Redirecionamento otimista: evita renderizar telas do ERP para quem não tem
 * cookie válido. A checagem que realmente vale é `exigirSessao()` no layout
 * autenticado e em cada server action.
 *
 * Next 16 chama este arquivo de `proxy.ts` (antigo `middleware.ts`).
 */
export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessao = await verificarSessao(request.cookies.get(COOKIE_SESSAO)?.value);

  if (!sessao && pathname !== "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (sessao && pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)"],
};
