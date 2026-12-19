// Amazon: o link de afiliado é o link do produto com o código de associado (tag).

/** Monta o link de afiliado da Amazon. `url` deve ser a página final do produto. */
export function linkAmazon(url: URL, codigoAssociado: string): string {
  const novo = new URL(url.toString());
  // Limpa parâmetros de rastreio de terceiros e deixa só o nosso código.
  const lixo = ["tag", "linkCode", "linkId", "ref_", "ref", "creative", "creativeASIN", "camp", "th", "psc"];
  lixo.forEach((p) => novo.searchParams.delete(p));
  // Se o link tem o código do produto (ASIN), usa o endereço curto /dp/ASIN.
  const asin = novo.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})/i)?.[1];
  if (asin) {
    novo.pathname = `/dp/${asin.toUpperCase()}`;
    novo.search = "";
  }
  novo.searchParams.set("tag", codigoAssociado);
  return novo.toString();
}
