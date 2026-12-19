// Lê nome, preço e foto do produto. Algumas lojas bloqueiam a leitura automática:
// nesse caso devolvemos o que der e a tela deixa nome e preço editáveis.

import { lerPreco } from "./copy";
import { detectarLoja, type Loja } from "./lojas";
import { dadosShopee } from "./shopee";
import type { DadosProduto } from "./tipos";

const VAZIO: DadosProduto = { nome: "", preco: null, precoAntigo: null, imagem: "" };

function decodificar(s: string): string {
  return s
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)))
    .trim();
}

/** Valor de <meta property="..." content="..."> (nas duas ordens de atributos). */
function meta(html: string, nome: string): string {
  const n = nome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const a = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${n}["'][^>]*content=["']([^"']*)["']`, "i"));
  const b = html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${n}["']`, "i"));
  return decodificar((a ?? b)?.[1] ?? "");
}

function acharProdutos(o: unknown, saida: Record<string, unknown>[]) {
  if (Array.isArray(o)) return o.forEach((x) => acharProdutos(x, saida));
  if (!o || typeof o !== "object") return;
  const r = o as Record<string, unknown>;
  const tipo = r["@type"];
  if (tipo === "Product" || (Array.isArray(tipo) && tipo.includes("Product"))) saida.push(r);
  if (r["@graph"]) acharProdutos(r["@graph"], saida);
}

/** Dados do bloco JSON-LD "Product" que muitas lojas colocam na página. */
function jsonLd(html: string): Partial<DadosProduto> {
  const produtos: Record<string, unknown>[] = [];
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { acharProdutos(JSON.parse(m[1]), produtos); } catch { /* bloco inválido: ignora */ }
  }
  const p = produtos[0];
  if (!p) return {};
  const oferta = (Array.isArray(p.offers) ? p.offers[0] : p.offers) as Record<string, unknown> | undefined;
  const img = Array.isArray(p.image) ? p.image[0] : p.image;
  return {
    nome: typeof p.name === "string" ? decodificar(p.name) : undefined,
    preco: lerPreco((oferta?.price ?? oferta?.lowPrice) as string | number | undefined) ?? undefined,
    imagem: typeof img === "string" ? img : ((img as { url?: string } | undefined)?.url ?? undefined),
  };
}

function limparTitulo(t: string): string {
  return t.split(/\s[|–—]\s|\s:\sAmazon/)[0].replace(/^Amazon\.com\.br\s*:\s*/i, "").trim();
}

async function lerPagina(url: URL, loja: Loja): Promise<DadosProduto> {
  const resp = await fetch(url, {
    redirect: "follow",
    signal: AbortSignal.timeout(8000),
    headers: {
      "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
      "accept-language": "pt-BR,pt;q=0.9",
    },
  });
  if (!resp.ok || !detectarLoja(new URL(resp.url))) return VAZIO;
  const html = (await resp.text()).slice(0, 2_000_000);

  const ld = jsonLd(html);
  const titulo = meta(html, "og:title") || meta(html, "twitter:title") || decodificar(html.match(/<title[^>]*>([^<]*)/i)?.[1] ?? "");
  let preco = ld.preco ?? lerPreco(meta(html, "product:price:amount") || meta(html, "og:price:amount"));
  if (preco == null && loja === "amazon") preco = lerPreco(html.match(/class="a-offscreen">\s*R\$\s*([\d.,]+)/)?.[1]);

  return {
    nome: limparTitulo(ld.nome || titulo),
    preco,
    precoAntigo: null,
    imagem: ld.imagem || meta(html, "og:image") || meta(html, "twitter:image"),
  };
}

/** Tenta a API (Shopee) e depois a página; nunca falha: devolve campos vazios se nada funcionar. */
export async function obterProduto(url: URL, loja: Loja): Promise<DadosProduto> {
  try {
    if (loja === "shopee" && process.env.SHOPEE_APP_ID && process.env.SHOPEE_SECRET) {
      const api = await dadosShopee(url, process.env.SHOPEE_APP_ID, process.env.SHOPEE_SECRET).catch(() => null);
      if (api?.nome) return api;
    }
    return await lerPagina(url, loja);
  } catch {
    return VAZIO;
  }
}
