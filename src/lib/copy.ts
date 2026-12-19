// Monta o texto do post a partir do modelo de Texto de Disparo.
import type { Config, TextoCfg } from "./config";
import type { Produto } from "./tipos";

/** Lê um preço digitado: "79,90", "R$ 1.299,90", "79.90". Devolve null se não for número. */
export function lerPreco(valor: string | number | null | undefined): number | null {
  if (valor == null) return null;
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : null;
  let s = valor.replace(/[^\d.,]/g, "");
  if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : null;
}

export const brl = (n: number) =>
  "R$ " + n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const sortear = <T,>(lista: T[]): T => lista[Math.floor(Math.random() * lista.length)];
const sorteiaEmoji = (campo: string) => {
  const itens = campo.split(/\s+/).filter(Boolean);
  return itens.length ? sortear(itens) : "";
};
const sorteiaLinha = (campo: string) => {
  const itens = campo.split("\n").map((l) => l.trim()).filter(Boolean);
  return itens.length ? sortear(itens) : "";
};

export function montarTexto(p: Produto, cfg: Config): string {
  const t: TextoCfg = { ...cfg.texto, ...(p.loja ? cfg.porLoja[p.loja] : {}) };
  const preco = p.preco != null ? brl(p.preco) : "";
  const antigo = p.precoAntigo != null && p.precoAntigo !== p.preco ? brl(p.precoAntigo) : "";

  // Modo avançado: texto livre com campos {produto} {preco} {precoAntigo} {parcelamento} {cupom} {link}
  if (t.avancado && t.textoLivre.trim()) {
    const modelo = sortear(t.textoLivre.split(/\n-{3,}\n/).filter((m) => m.trim()));
    const valores: Record<string, string> = {
      produto: p.nome, preco, precoAntigo: antigo, parcelamento: p.parcelamento, cupom: p.cupom, link: p.link,
    };
    return modelo
      .split("\n")
      // some a linha inteira se ela usa um campo que está vazio (ex.: sem cupom)
      .filter((linha) => ![...linha.matchAll(/\{(\w+)\}/g)].some(([, k]) => k in valores && !valores[k]))
      .join("\n")
      .replace(/\{(\w+)\}/g, (m, k: string) => (k in valores ? valores[k] : m))
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  // Modo simples: segue a ordem da pré-visualização do painel de referência.
  const linhas: string[] = [];
  linhas.push(`${sorteiaEmoji(t.emojiTitulo)} ${p.nome}`.trim(), "");
  const por = `${sorteiaEmoji(t.emojiAntes)} ${preco}${t.emojiDepois ? " " + sorteiaEmoji(t.emojiDepois) : ""}`.trim();
  // No WhatsApp, ~texto~ fica riscado.
  linhas.push(antigo ? `De ~${antigo}~ por ${por}` : `Por ${por}`);
  if (p.parcelamento) linhas.push(p.parcelamento);
  if (p.cupom) linhas.push("", `🎟️ Use o cupom: ${p.cupom}`);
  linhas.push("", `${sorteiaLinha(t.chamada)} ${p.link}`.trim());
  if (t.rodape.trim()) linhas.push("", t.rodape.trim());
  return linhas.join("\n");
}
