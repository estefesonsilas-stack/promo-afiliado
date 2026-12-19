// Protege o site e a API com a senha (SITE_PASSWORD). Sem isso, qualquer pessoa com o endereço
// poderia gastar a sua chave da Shopee. O leitor local entra com o cabeçalho x-leitor-secret.
// O bot do Telegram tem a própria proteção (segredo do webhook + lista de autorizados).
import { NextResponse, type NextRequest } from "next/server";
import { hashSenha, NOME_COOKIE } from "@/lib/auth";

export async function middleware(req: NextRequest) {
  const senha = process.env.SITE_PASSWORD?.trim();
  const leitor = process.env.LEITOR_SECRET;

  if (leitor && req.headers.get("x-leitor-secret") === leitor) return NextResponse.next();
  if (senha && req.cookies.get(NOME_COOKIE)?.value === (await hashSenha(senha))) return NextResponse.next();

  if (req.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/login", req.url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/telegram|api/login|login).*)"],
};
