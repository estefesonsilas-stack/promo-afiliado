// Webhook do bot do Telegram: POST /api/telegram
// Protegido pelo segredo do webhook; só responde a IDs autorizados (dono + quem mandar o ACCESS_CODE).

import { after } from "next/server";
import { getConfig } from "@/lib/config";
import { lerPreco, montarTexto } from "@/lib/copy";
import { lerItem, salvarItem } from "@/lib/fila";
import { gerarImagem } from "@/lib/imagem";
import { abrirLinkCurto, detectarLoja, lerUrl } from "@/lib/lojas";
import { obterProduto } from "@/lib/produto";
import { redis, temRedis } from "@/lib/redis";
import { enviarFoto, enviarTexto, responderCallback } from "@/lib/telegram";
import type { Produto } from "@/lib/tipos";
import type { Loja } from "@/lib/lojas";

export const maxDuration = 60;

type Mensagem = { chat: { id: number }; from?: { id: number; first_name?: string; username?: string }; text?: string };
type Update = {
  message?: Mensagem;
  callback_query?: { id: string; from: { id: number }; data?: string; message?: Mensagem };
};

// Conversa em andamento quando a loja bloqueou a leitura e precisamos perguntar nome/preço.
type Pendente = {
  link: string; loja: Loja; cupom: string; nome: string; preco: number | null; precoAntigo: number | null;
  imagem: string; etapa: "nome" | "preco";
};

export async function POST(req: Request) {
  if (req.headers.get("x-telegram-bot-api-secret-token") !== process.env.TELEGRAM_WEBHOOK_SECRET) {
    return new Response("Não autorizado", { status: 401 });
  }
  const update = (await req.json().catch(() => null)) as Update | null;
  if (!update) return Response.json({ ok: true });
  // Responde ao Telegram na hora e continua o trabalho em seguida.
  after(async () => {
    try { await tratar(update); } catch (e) { console.error("telegram:", e); }
  });
  return Response.json({ ok: true });
}

const ehDono = (id: number) => String(id) === process.env.TELEGRAM_OWNER_ID;

async function autorizado(id: number): Promise<boolean> {
  if (ehDono(id)) return true;
  if (!temRedis()) return false;
  return (await redis<number>("SISMEMBER", "tg:autorizados", id)) === 1;
}

async function tratar(u: Update) {
  if (u.callback_query) return tratarBotao(u.callback_query);
  const m = u.message;
  if (!m?.from || !m.text) return;
  const chat = m.chat.id;
  const uid = m.from.id;
  const texto = m.text.trim();

  // Acesso: quem manda o código de acesso entra na lista de autorizados.
  if (!(await autorizado(uid))) {
    const codigo = process.env.ACCESS_CODE;
    if (codigo && texto === codigo && temRedis()) {
      await redis("SADD", "tg:autorizados", uid);
      await redis("HSET", "tg:nomes", String(uid), m.from.first_name ?? m.from.username ?? "sem nome");
      return enviarTexto(chat, "✅ Acesso liberado! Cole aqui o seu link de afiliado (opcional: cupom e preço, ex.: link PROMO30 79,90).");
    }
    return enviarTexto(chat, "🔒 Acesso restrito. Envie o código de acesso para usar o bot.");
  }

  if (texto.startsWith("/start") || texto.startsWith("/ajuda")) {
    return enviarTexto(chat, "Cole o link de afiliado do produto (Shopee, Amazon, Mercado Livre ou Magalu).\nCupom e preço na mesma mensagem: link PROMO30 79,90");
  }
  if (texto.startsWith("/pessoas")) return comandoPessoas(chat, uid);
  if (texto.startsWith("/remover")) return comandoRemover(chat, uid, texto);

  const link = texto.match(/https?:\/\/\S+/)?.[0];
  if (link) {
    await redis("DEL", `tg:pend:${uid}`).catch(() => undefined);
    const resto = texto.replace(link, "").split(/\s+/).filter(Boolean);
    // "79,90" é preço; qualquer outra palavra é cupom
    const precoTxt = resto.find((t) => /^(R\$)?\d+([.,]\d{1,2})?$/.test(t));
    const cupom = resto.find((t) => t !== precoTxt) ?? "";
    return iniciar(chat, uid, link, cupom.toUpperCase(), lerPreco(precoTxt));
  }
  return continuarPendente(chat, uid, texto);
}

async function iniciar(chat: number, uid: number, link: string, cupom: string, precoInformado: number | null) {
  await enviarTexto(chat, "gerando...");
  const url = lerUrl(link);
  const loja = url && detectarLoja(url);
  if (!url || !loja) return enviarTexto(chat, "Não reconheci a loja. Use links da Shopee, Amazon, Mercado Livre ou Magalu.");

  const final = await abrirLinkCurto(url);
  const d = await obterProduto(final, loja);
  const pend: Pendente = {
    link, loja, cupom, nome: d.nome, preco: precoInformado ?? d.preco, precoAntigo: d.precoAntigo, imagem: d.imagem, etapa: "nome",
  };
  return avancar(chat, uid, pend);
}

// Se a loja bloqueou a leitura, pergunta o que falta (nome, depois preço).
async function avancar(chat: number, uid: number, p: Pendente) {
  if (!p.nome) return perguntar(chat, uid, { ...p, etapa: "nome" }, "A loja bloqueou a leitura. Qual é o nome do produto?");
  if (p.preco == null) return perguntar(chat, uid, { ...p, etapa: "preco" }, "Qual é o preço? Ex.: 79,90");
  await redis("DEL", `tg:pend:${uid}`).catch(() => undefined);
  return responderPost(chat, p);
}

async function perguntar(chat: number, uid: number, p: Pendente, pergunta: string) {
  if (!temRedis()) return enviarTexto(chat, "Não consegui ler a página e o armazenamento não está configurado. Envie de novo com o preço: link 79,90");
  await redis("SET", `tg:pend:${uid}`, JSON.stringify(p), "EX", 1800);
  return enviarTexto(chat, pergunta);
}

async function continuarPendente(chat: number, uid: number, texto: string) {
  const bruto = temRedis() ? await redis<string | null>("GET", `tg:pend:${uid}`) : null;
  if (!bruto) return enviarTexto(chat, "Cole o link de afiliado do produto para eu montar o post.");
  const p = JSON.parse(bruto) as Pendente;
  if (p.etapa === "nome") return avancar(chat, uid, { ...p, nome: texto });
  const preco = lerPreco(texto);
  if (preco == null) return enviarTexto(chat, "Não entendi o preço. Digite assim: 79,90");
  return avancar(chat, uid, { ...p, preco });
}

async function responderPost(chat: number, p: Pendente) {
  const cfg = await getConfig();
  const produto: Produto = {
    nome: p.nome, preco: p.preco, precoAntigo: p.precoAntigo, imagem: p.imagem, parcelamento: "",
    cupom: p.cupom, link: p.link, loja: p.loja,
  };
  const png = await (await gerarImagem(produto, cfg.story)).arrayBuffer();
  await enviarFoto(chat, png, montarTexto(produto, cfg));
}

async function comandoPessoas(chat: number, uid: number) {
  if (!ehDono(uid)) return enviarTexto(chat, "Só o dono do bot gerencia as pessoas.");
  if (!temRedis()) return enviarTexto(chat, "Configure o Upstash Redis para gerenciar pessoas.");
  const ids = await redis<string[]>("SMEMBERS", "tg:autorizados");
  if (!ids.length) return enviarTexto(chat, "Ninguém além de você tem acesso ainda.");
  const nomes = await redis<(string | null)[]>("HMGET", "tg:nomes", ...ids);
  return enviarTexto(chat, "Pessoas com acesso:\n" + ids.map((id, i) => `• ${nomes[i] ?? "sem nome"} — ${id}`).join("\n") + "\n\nPara remover: /remover ID");
}

async function comandoRemover(chat: number, uid: number, texto: string) {
  if (!ehDono(uid)) return enviarTexto(chat, "Só o dono do bot gerencia as pessoas.");
  const id = texto.split(/\s+/)[1];
  if (!id || !/^\d+$/.test(id)) return enviarTexto(chat, "Use: /remover ID (veja os IDs em /pessoas)");
  const n = await redis<number>("SREM", "tg:autorizados", id);
  await redis("HDEL", "tg:nomes", id);
  return enviarTexto(chat, n ? `Removido: ${id}` : "Esse ID não estava na lista.");
}

// Botões Aprovar / Descartar da fila (só o dono).
async function tratarBotao(cb: NonNullable<Update["callback_query"]>) {
  if (!ehDono(cb.from.id)) return responderCallback(cb.id, "Só o dono aprova.");
  const [acao, id] = (cb.data ?? "").split(":");
  const item = id ? await lerItem(id).catch(() => null) : null;
  if (!item) return responderCallback(cb.id, "Item não encontrado.");
  if (acao === "ap") {
    if (!item.linkAfiliado) return responderCallback(cb.id, "Falta o link de afiliado: abra a fila no site e cole.");
    await salvarItem({ ...item, status: "aprovado" });
    return responderCallback(cb.id, "Aprovado! Vai para o grupo em breve.");
  }
  await salvarItem({ ...item, status: "descartado" });
  return responderCallback(cb.id, "Descartado.");
}
