// PATCH /api/fila/:id { acao: "aprovar" | "descartar" | "editar", campos? }
import { NextResponse } from "next/server";
import { lerPreco } from "@/lib/copy";
import { lerItem, refazerTexto, salvarItem, type Item } from "@/lib/fila";
import { lerUrl } from "@/lib/lojas";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = (await req.json().catch(() => ({}))) as { acao?: string; campos?: Record<string, string>; texto?: string };
  let item = await lerItem(id);
  if (!item) return NextResponse.json({ erro: "Item não encontrado." }, { status: 404 });

  if (b.acao === "descartar") item = { ...item, status: "descartado" };
  else if (b.acao === "editar" || b.acao === "aprovar") {
    const c = b.campos;
    if (c) {
      const atualizado: Item = {
        ...item,
        nome: c.nome ?? item.nome,
        preco: "preco" in c ? lerPreco(c.preco) : item.preco,
        precoAntigo: "precoAntigo" in c ? lerPreco(c.precoAntigo) : item.precoAntigo,
        cupom: (c.cupom ?? item.cupom).toUpperCase(),
        parcelamento: c.parcelamento ?? item.parcelamento,
        linkAfiliado: c.linkAfiliado ?? item.linkAfiliado,
      };
      item = await refazerTexto(atualizado);
    }
    if (typeof b.texto === "string") item = { ...item, texto: b.texto }; // texto editado à mão vale mais
    if (b.acao === "aprovar") {
      if (!lerUrl(item.linkAfiliado)) {
        return NextResponse.json({ erro: "Cole o link de afiliado antes de aprovar." }, { status: 400 });
      }
      item = { ...item, status: "aprovado" };
    }
  } else return NextResponse.json({ erro: "Ação inválida." }, { status: 400 });

  await salvarItem(item);
  return NextResponse.json({ item });
}
