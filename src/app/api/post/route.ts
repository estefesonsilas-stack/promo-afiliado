// POST /api/post  { produto } → texto do post montado com o modelo de Texto de Disparo.
import { NextResponse } from "next/server";
import { getConfig } from "@/lib/config";
import { lerPreco, montarTexto } from "@/lib/copy";
import type { Produto } from "@/lib/tipos";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, string | number | null>;
  const produto: Produto = {
    nome: String(b.nome ?? ""), preco: lerPreco(b.preco), precoAntigo: lerPreco(b.precoAntigo),
    imagem: "", parcelamento: String(b.parcelamento ?? ""), cupom: String(b.cupom ?? "").toUpperCase(),
    link: String(b.link ?? ""), loja: (b.loja as Produto["loja"]) ?? null,
  };
  return NextResponse.json({ texto: montarTexto(produto, await getConfig()) });
}
