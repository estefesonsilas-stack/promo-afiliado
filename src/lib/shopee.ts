// Shopee: link curto de afiliado e dados do produto pela API Open API de afiliados (GraphQL).
// Precisa de SHOPEE_APP_ID e SHOPEE_SECRET (painel de afiliados → Open API).

import { createHash } from "node:crypto";
import type { DadosProduto } from "./tipos";

const ENDPOINT = "https://open-api.affiliate.shopee.com.br/graphql";

async function chamar(query: string, appId: string, segredo: string) {
  const corpo = JSON.stringify({ query });
  // Assinatura exigida pela Shopee: SHA256(AppId + Timestamp + Corpo + Segredo)
  const timestamp = Math.floor(Date.now() / 1000);
  const assinatura = createHash("sha256").update(`${appId}${timestamp}${corpo}${segredo}`).digest("hex");
  const resp = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `SHA256 Credential=${appId}, Timestamp=${timestamp}, Signature=${assinatura}`,
    },
    body: corpo,
    signal: AbortSignal.timeout(8000),
  });
  const json = await resp.json().catch(() => null);
  if (!json || json.errors?.length) {
    throw new Error(`A Shopee recusou o pedido (${json?.errors?.[0]?.message ?? "resposta " + resp.status}).`);
  }
  return json.data;
}

export async function linkShopee(urlOriginal: string, appId: string, segredo: string): Promise<string> {
  const data = await chamar(
    `mutation { generateShortLink(input: { originUrl: ${JSON.stringify(urlOriginal)} }) { shortLink } }`,
    appId,
    segredo,
  );
  const link = data?.generateShortLink?.shortLink;
  if (!link) throw new Error("A Shopee não devolveu o link curto.");
  return link;
}

/** Extrai shopId e itemId de links como .../produto-i.123.456 ou .../product/123/456 */
export function idsShopee(url: URL): { shopId: string; itemId: string } | null {
  const m = url.pathname.match(/-i\.(\d+)\.(\d+)/) ?? url.pathname.match(/\/product\/(\d+)\/(\d+)/);
  return m ? { shopId: m[1], itemId: m[2] } : null;
}

/** Nome, preço e foto direto da API (a página da Shopee carrega por JavaScript e a leitura direta costuma falhar). */
export async function dadosShopee(url: URL, appId: string, segredo: string): Promise<DadosProduto | null> {
  const ids = idsShopee(url);
  if (!ids) return null;
  const data = await chamar(
    `{ productOfferV2(shopId: ${ids.shopId}, itemId: ${ids.itemId}) { nodes { productName price priceMin imageUrl priceDiscountRate } } }`,
    appId,
    segredo,
  );
  const no = data?.productOfferV2?.nodes?.[0];
  if (!no) return null;
  const preco = parseFloat(no.priceMin ?? no.price);
  const desconto = Number(no.priceDiscountRate);
  return {
    nome: String(no.productName ?? ""),
    preco: Number.isFinite(preco) ? preco : null,
    // preço antigo calculado a partir do desconto informado pela loja (dá para editar na tela)
    precoAntigo: Number.isFinite(preco) && desconto > 0 && desconto < 95 ? Math.round((preco / (1 - desconto / 100)) * 100) / 100 : null,
    imagem: String(no.imageUrl ?? ""),
  };
}
