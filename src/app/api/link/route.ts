// POST /api/link  { url, linkManual? } → reconhece a loja e devolve o link de afiliado.
import { NextResponse } from "next/server";
import { resolverAfiliado } from "@/lib/afiliado";

export async function POST(req: Request) {
  const { url, linkManual } = (await req.json().catch(() => ({}))) as { url?: string; linkManual?: string };
  const r = await resolverAfiliado(url ?? "", linkManual);
  if (!r.ok) return NextResponse.json({ erro: r.erro }, { status: r.status });
  return NextResponse.json({
    loja: r.loja, nomeLoja: r.nomeLoja, linkAfiliado: r.linkAfiliado,
    precisaLinkManual: r.precisaLinkManual, paginaProduto: r.final.toString(),
  });
}
