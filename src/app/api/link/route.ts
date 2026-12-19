// POST /api/link  { url, linkManual? }
// Reconhece a loja e devolve o link de afiliado.

import { NextResponse } from "next/server";
import { abrirLinkCurto, detectarLoja, lerUrl, NOMES_LOJAS } from "@/lib/lojas";
import { linkAmazon } from "@/lib/amazon";
import { linkShopee } from "@/lib/shopee";

export async function POST(req: Request) {
  const { url, linkManual } = (await req.json().catch(() => ({}))) as { url?: string; linkManual?: string };

  const entrada = lerUrl(url ?? "");
  if (!entrada) return erro("Isso não parece um link. Ele deve começar com https://");

  const loja = detectarLoja(entrada);
  if (!loja) return erro("Não reconheci a loja. Use links da Shopee, Amazon, Mercado Livre ou Magalu.");

  // Mercado Livre e Magalu: não há API. O usuário gera o link no portal da loja e cola aqui.
  if (loja === "mercadolivre" || loja === "magalu") {
    const colado = lerUrl(linkManual ?? "");
    if (!colado) {
      return NextResponse.json({ loja, nomeLoja: NOMES_LOJAS[loja], precisaLinkManual: true });
    }
    if (detectarLoja(colado) !== loja) return erro(`O link colado não é do ${NOMES_LOJAS[loja]}.`);
    return NextResponse.json({ loja, nomeLoja: NOMES_LOJAS[loja], linkAfiliado: colado.toString() });
  }

  // Shopee e Amazon: abre links curtos para chegar à página final do produto.
  const final = await abrirLinkCurto(entrada);
  try {
    if (loja === "amazon") {
      const codigo = process.env.AMAZON_ASSOCIATE_TAG;
      if (!codigo) return erro("Falta configurar AMAZON_ASSOCIATE_TAG no servidor.", 500);
      return NextResponse.json({ loja, nomeLoja: NOMES_LOJAS[loja], linkAfiliado: linkAmazon(final, codigo), paginaProduto: final.toString() });
    }
    const appId = process.env.SHOPEE_APP_ID;
    const segredo = process.env.SHOPEE_SECRET;
    if (!appId || !segredo) return erro("Faltam SHOPEE_APP_ID e SHOPEE_SECRET no servidor.", 500);
    const link = await linkShopee(final.toString(), appId, segredo);
    return NextResponse.json({ loja, nomeLoja: NOMES_LOJAS[loja], linkAfiliado: link, paginaProduto: final.toString() });
  } catch (e) {
    return erro(e instanceof Error ? e.message : "Erro ao gerar o link.", 502);
  }
}

function erro(mensagem: string, status = 400) {
  return NextResponse.json({ erro: mensagem }, { status });
}
