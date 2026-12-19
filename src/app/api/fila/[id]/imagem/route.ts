// GET /api/fila/:id/imagem → PNG da arte do item.
import { NextResponse } from "next/server";
import { getConfig } from "@/lib/config";
import { lerItem } from "@/lib/fila";
import { gerarImagem } from "@/lib/imagem";

export const maxDuration = 30;

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const item = await lerItem((await params).id);
  if (!item) return NextResponse.json({ erro: "Item não encontrado." }, { status: 404 });
  return gerarImagem(item, (await getConfig()).story);
}
