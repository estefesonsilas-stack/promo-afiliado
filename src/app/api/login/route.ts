// POST /api/login { senha } → grava o cookie de acesso se a senha estiver certa.
import { NextResponse } from "next/server";
import { hashSenha, NOME_COOKIE } from "@/lib/auth";

export async function POST(req: Request) {
  const { senha } = (await req.json().catch(() => ({}))) as { senha?: string };
  const certa = process.env.SITE_PASSWORD;
  if (!certa) return NextResponse.json({ erro: "Falta configurar SITE_PASSWORD no servidor." }, { status: 500 });
  if (!senha || senha !== certa) return NextResponse.json({ erro: "Senha incorreta." }, { status: 401 });
  const resp = NextResponse.json({ ok: true });
  resp.cookies.set(NOME_COOKIE, await hashSenha(certa), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30,
  });
  return resp;
}
