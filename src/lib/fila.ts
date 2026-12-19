// Fila de aprovação: promoções recebidas esperando o seu Aprovar / Editar / Descartar.
import { createHash, randomUUID } from "node:crypto";
import { getConfig } from "./config";
import { montarTexto } from "./copy";
import { redis } from "./redis";
import type { Loja } from "./lojas";
import type { Produto } from "./tipos";

export type Status = "pendente" | "aprovado" | "enviado" | "descartado";

export type Item = {
  id: string;
  criado: number;
  origem: "whatsapp" | "telegram" | "site";
  grupoOrigem?: string;
  status: Status;
  loja: Loja | null;
  linkOriginal: string;
  linkAfiliado: string; // vazio quando a loja precisa do link colado (Mercado Livre/Magalu)
  nome: string;
  preco: number | null;
  precoAntigo: number | null;
  parcelamento: string;
  cupom: string;
  imagem: string;
  texto: string;
};

const chaveItem = (id: string) => `fila:item:${id}`;
const AVISO_SEM_LINK = "[COLE AQUI O LINK DE AFILIADO]";

export const produtoDoItem = (i: Item): Produto => ({
  nome: i.nome, preco: i.preco, precoAntigo: i.precoAntigo, imagem: i.imagem,
  parcelamento: i.parcelamento, cupom: i.cupom, loja: i.loja, link: i.linkAfiliado || AVISO_SEM_LINK,
});

/** Refaz o texto do post com o modelo atual (depois de editar o item). */
export async function refazerTexto(i: Item): Promise<Item> {
  return { ...i, texto: montarTexto(produtoDoItem(i), await getConfig()) };
}

/** Chave que identifica "o mesmo produto": domínio + caminho, sem parâmetros de rastreio. */
export function chaveProduto(link: string): string {
  try {
    const u = new URL(link);
    return createHash("sha1").update(u.hostname.replace(/^www\./, "") + u.pathname.replace(/\/$/, "")).digest("hex");
  } catch {
    return createHash("sha1").update(link).digest("hex");
  }
}

/** Marca o produto como visto por algumas horas. Devolve false se já tinha sido visto (duplicado). */
export async function registrarVisto(link: string, horas = 6): Promise<boolean> {
  const r = await redis<string | null>("SET", `dedup:${chaveProduto(link)}`, "1", "NX", "EX", horas * 3600);
  return r === "OK";
}

export async function criarItem(dados: Omit<Item, "id" | "criado" | "status" | "texto">): Promise<Item> {
  const base: Item = { ...dados, id: randomUUID().slice(0, 8), criado: Date.now(), status: "pendente", texto: "" };
  const item = await refazerTexto(base);
  await redis("SET", chaveItem(item.id), JSON.stringify(item), "EX", 7 * 24 * 3600);
  await redis("LPUSH", "fila:ids", item.id);
  await redis("LTRIM", "fila:ids", 0, 199);
  return item;
}

export async function lerItem(id: string): Promise<Item | null> {
  const bruto = await redis<string | null>("GET", chaveItem(id));
  return bruto ? (JSON.parse(bruto) as Item) : null;
}

export async function salvarItem(item: Item): Promise<void> {
  await redis("SET", chaveItem(item.id), JSON.stringify(item), "EX", 7 * 24 * 3600);
}

export async function listarItens(limite = 50): Promise<Item[]> {
  const ids = await redis<string[]>("LRANGE", "fila:ids", 0, limite - 1);
  if (!ids.length) return [];
  const brutos = await redis<(string | null)[]>("MGET", ...ids.map(chaveItem));
  return brutos.filter((b): b is string => Boolean(b)).map((b) => JSON.parse(b) as Item);
}

/**
 * Próximo item aprovado para enviar ao grupo, respeitando o intervalo entre envios
 * (INTERVALO_ENVIO_MIN, padrão 4 minutos) para não parecer spam.
 */
export async function proximoParaEnviar(): Promise<Item | null> {
  const minutos = Number(process.env.INTERVALO_ENVIO_MIN ?? 4);
  const ultimo = Number((await redis<string | null>("GET", "fila:ultimo_envio")) ?? 0);
  if (Date.now() - ultimo < minutos * 60_000) return null;
  const itens = await listarItens(50);
  // do mais antigo para o mais novo
  return itens.filter((i) => i.status === "aprovado").sort((a, b) => a.criado - b.criado)[0] ?? null;
}

export async function marcarEnviado(item: Item): Promise<void> {
  await salvarItem({ ...item, status: "enviado" });
  await redis("SET", "fila:ultimo_envio", String(Date.now()));
}
