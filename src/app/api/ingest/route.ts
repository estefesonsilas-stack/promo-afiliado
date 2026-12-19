// POST /api/ingest { link, preco?, cupom?, grupo? } — usado pelo leitor de grupos.
import { NextResponse } from "next/server";
import { enfileirarLink } from "@/lib/pipeline";

export const maxDuration = 60;

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, string | undefined>;
  if (!b.link) return NextResponse.json({ erro: "Falta o link." }, { status: 400 });
  try {
    const r = await enfileirarLink({ link: b.link, preco: b.preco, cupom: b.cupom, grupo: b.grupo, origem: "whatsapp" });
    return NextResponse.json({ id: r.item?.id, duplicado: r.duplicado ?? false, erro: r.erro });
  } catch (e) {
    return NextResponse.json({ erro: e instanceof Error ? e.message : "Erro" }, { status: 500 });
  }
}
