// Reconhece a loja e gera o link de afiliado (usado pelo site e pela fila).
import { linkAmazon } from "./amazon";
import { abrirLinkCurto, detectarLoja, lerUrl, NOMES_LOJAS, type Loja } from "./lojas";
import { linkShopee } from "./shopee";

export type ResultadoAfiliado =
  | { ok: false; erro: string; status: number }
  | { ok: true; loja: Loja; nomeLoja: string; final: URL; linkAfiliado?: string; precisaLinkManual?: boolean };

export async function resolverAfiliado(urlTexto: string, linkManual?: string): Promise<ResultadoAfiliado> {
  const falha = (erro: string, status = 400): ResultadoAfiliado => ({ ok: false, erro, status });

  const entrada = lerUrl(urlTexto);
  if (!entrada) return falha("Isso não parece um link. Ele deve começar com https://");
  const loja = detectarLoja(entrada);
  if (!loja) return falha("Não reconheci a loja. Use links da Shopee, Amazon, Mercado Livre ou Magalu.");
  const nomeLoja = NOMES_LOJAS[loja];

  const final = await abrirLinkCurto(entrada); // abre links curtos até a página do produto

  // Mercado Livre e Magalu: sem API. O link de afiliado vem do portal da loja, colado pelo usuário.
  if (loja === "mercadolivre" || loja === "magalu") {
    const colado = lerUrl(linkManual ?? "");
    if (!colado) return { ok: true, loja, nomeLoja, final, precisaLinkManual: true };
    if (detectarLoja(colado) !== loja) return falha(`O link colado não é do ${nomeLoja}.`);
    return { ok: true, loja, nomeLoja, final, linkAfiliado: colado.toString() };
  }

  try {
    if (loja === "amazon") {
      const codigo = process.env.AMAZON_ASSOCIATE_TAG;
      if (!codigo) return falha("Falta configurar AMAZON_ASSOCIATE_TAG no servidor.", 500);
      return { ok: true, loja, nomeLoja, final, linkAfiliado: linkAmazon(final, codigo) };
    }
    const appId = process.env.SHOPEE_APP_ID;
    const segredo = process.env.SHOPEE_SECRET;
    if (!appId || !segredo) return falha("Faltam SHOPEE_APP_ID e SHOPEE_SECRET no servidor.", 500);
    return { ok: true, loja, nomeLoja, final, linkAfiliado: await linkShopee(final.toString(), appId, segredo) };
  } catch (e) {
    return falha(e instanceof Error ? e.message : "Erro ao gerar o link.", 502);
  }
}
