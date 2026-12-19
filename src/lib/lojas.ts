// Reconhece a loja de um link e abre links curtos até a página final do produto.

export type Loja = "shopee" | "amazon" | "mercadolivre" | "magalu";

// Domínios de cada loja (inclui os encurtadores). Só abrimos links desses domínios,
// para o servidor não ser usado para visitar endereços aleatórios.
const DOMINIOS: Record<Loja, string[]> = {
  shopee: ["shopee.com.br", "shp.ee"],
  amazon: ["amazon.com.br", "amazon.com", "amzn.to", "amzn.com", "a.co"],
  mercadolivre: ["mercadolivre.com.br", "mercadolivre.com", "meli.la"],
  magalu: ["magazineluiza.com.br", "magazinevoce.com.br", "magalu.com", "magalu.com.br"],
};

export const NOMES_LOJAS: Record<Loja, string> = {
  shopee: "Shopee",
  amazon: "Amazon",
  mercadolivre: "Mercado Livre",
  magalu: "Magalu",
};

/** Lê um texto como URL http(s). Devolve null se não for um link válido. */
export function lerUrl(texto: string): URL | null {
  try {
    const url = new URL(texto.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

/** Diz de qual loja é o link (ou null se não for de nenhuma das quatro). */
export function detectarLoja(url: URL): Loja | null {
  const host = url.hostname.toLowerCase();
  for (const loja of Object.keys(DOMINIOS) as Loja[]) {
    if (DOMINIOS[loja].some((d) => host === d || host.endsWith("." + d))) return loja;
  }
  return null;
}

/**
 * Segue os redirecionamentos de links curtos (amzn.to, s.shopee.com.br...) até a página final.
 * Cada salto precisa continuar dentro de uma das lojas. Se algo falhar, devolve o link original.
 */
export async function abrirLinkCurto(url: URL, maxSaltos = 6): Promise<URL> {
  let atual = url;
  for (let i = 0; i < maxSaltos; i++) {
    if (!detectarLoja(atual)) return atual;
    try {
      const resp = await fetch(atual, {
        method: "GET",
        redirect: "manual",
        signal: AbortSignal.timeout(6000),
        headers: { "user-agent": "Mozilla/5.0 (compatible; PromoAfiliado/1.0)" },
      });
      const destino = resp.headers.get("location");
      if (resp.status >= 300 && resp.status < 400 && destino) {
        atual = new URL(destino, atual);
        continue;
      }
      return atual; // não redirecionou: é a página final
    } catch {
      return atual;
    }
  }
  return atual;
}

// Sites de onde aceitamos baixar a foto do produto (evita o servidor buscar endereços aleatórios).
const HOSTS_FOTO = [
  "susercontent.com", "shopee.com.br", "media-amazon.com", "ssl-images-amazon.com", "amazon.com.br",
  "mlstatic.com", "mlcdn.com.br", "magazineluiza.com.br", "magalu.com",
];

/** Foto aceita: imagem enviada pelo usuário (data:) ou https de um dos sites acima. */
export function fotoPermitida(src: string, aceitarDataUrl = false): boolean {
  if (aceitarDataUrl && /^data:image\/(png|jpe?g|webp);base64,/.test(src)) return true;
  const url = lerUrl(src);
  if (!url || url.protocol !== "https:") return false;
  return HOSTS_FOTO.some((d) => url.hostname === d || url.hostname.endsWith("." + d));
}
