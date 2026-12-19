// POST /api/produto  { url } → nome, preço e foto lidos da página (campos vazios se a loja bloquear).
import { NextResponse } from "next/server";
import { detectarLoja, lerUrl } from "@/lib/lojas";
import { obterProduto } from "@/lib/produto";

export const maxDuration = 30;

export async function POST(req: Request) {
  const { url } = (await req.json().catch(() => ({}))) as { url?: string };
  const u = lerUrl(url ?? "");
  const loja = u && detectarLoja(u);
  if (!u || !loja) return NextResponse.json({ erro: "Link de loja inválido." }, { status: 400 });
  return NextResponse.json(await obterProduto(u, loja));
}
