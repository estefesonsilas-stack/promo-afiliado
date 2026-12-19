// Shopee: gera o link curto de afiliado pela API Open API de afiliados (GraphQL).
// Precisa de SHOPEE_APP_ID e SHOPEE_SECRET (painel de afiliados → Open API).

import { createHash } from "node:crypto";

const ENDPOINT = "https://open-api.affiliate.shopee.com.br/graphql";

export async function linkShopee(urlOriginal: string, appId: string, segredo: string): Promise<string> {
  // A chamada GraphQL: pedimos o link curto para a URL do produto.
  const query = `mutation { generateShortLink(input: { originUrl: ${JSON.stringify(urlOriginal)} }) { shortLink } }`;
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
  const link = json?.data?.generateShortLink?.shortLink;
  if (!link) {
    const erro = json?.errors?.[0]?.message ?? `resposta ${resp.status}`;
    throw new Error(`A Shopee não gerou o link (${erro}).`);
  }
  return link;
}
