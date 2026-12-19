// POST /api/fila/:id/enviado → o leitor avisa que já mandou o post ao grupo.
import { NextResponse } from "next/server";
import { lerItem, marcarEnviado } from "@/lib/fila";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const item = await lerItem((await params).id);
  if (!item) return NextResponse.json({ erro: "Item não encontrado." }, { status: 404 });
  await marcarEnviado(item);
  return NextResponse.json({ ok: true });
}
