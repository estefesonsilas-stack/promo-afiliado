// Leitor de grupos do WhatsApp (roda no SEU computador).
//  1) Lê as mensagens dos grupos de origem e manda cada link de loja novo para o site (/api/ingest).
//  2) A cada 30 segundos pergunta ao site se há post APROVADO e envia ao(s) seu(s) grupo(s) de destino.
// Usa uma biblioteca NÃO oficial (Baileys): use um chip separado e envie devagar. Há risco de banimento.

import makeWASocket, { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } from "@whiskeysockets/baileys";
import qrcode from "qrcode-terminal";
import pino from "pino";

const SITE = (process.env.SITE_URL ?? "").replace(/\/$/, "");
const SEGREDO = process.env.LEITOR_SECRET ?? "";
const lista = (v) => (v ?? "").split(",").map((s) => s.trim()).filter(Boolean);
const ORIGEM = lista(process.env.GRUPOS_ORIGEM);
const DESTINO = lista(process.env.GRUPOS_DESTINO);

if (!SITE || !SEGREDO || !ORIGEM.length) {
  console.error("Preencha SITE_URL, LEITOR_SECRET e GRUPOS_ORIGEM no arquivo leitor/.env");
  process.exit(1);
}

// Só links destas lojas interessam; o resto da mensagem é ignorado.
const LOJA = /https?:\/\/(?:[\w-]+\.)*(?:shopee\.com\.br|shp\.ee|amazon\.com\.br|amzn\.to|a\.co|mercadolivre\.com(?:\.br)?|meli\.la|magazineluiza\.com\.br|magazinevoce\.com\.br|magalu\.com(?:\.br)?)\/?\S*/i;

const api = (caminho, opcoes = {}) =>
  fetch(SITE + caminho, { ...opcoes, headers: { "x-leitor-secret": SEGREDO, "content-type": "application/json", ...opcoes.headers } });

const vistos = new Map(); // evita reenviar o mesmo link várias vezes seguidas (o site também confere)
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function iniciar() {
  const { state, saveCreds } = await useMultiFileAuthState("auth"); // guarda o login (pasta auth/)
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({ version, auth: state, logger: pino({ level: "silent" }), syncFullHistory: false });
  const grupos = new Map(); // id do grupo -> nome

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      console.log("\nEscaneie o QR code: WhatsApp > Aparelhos conectados > Conectar um aparelho\n");
      qrcode.generate(qr, { small: true });
    }
    if (connection === "open") {
      const todos = await sock.groupFetchAllParticipating();
      for (const g of Object.values(todos)) grupos.set(g.id, g.subject);
      console.log(`Conectado. ${grupos.size} grupos encontrados.`);
      for (const nome of [...ORIGEM, ...DESTINO]) {
        if (![...grupos.values()].includes(nome)) console.warn(`⚠️  Grupo não encontrado (confira o nome exato): "${nome}"`);
      }
    }
    if (connection === "close") {
      const codigo = lastDisconnect?.error?.output?.statusCode;
      if (codigo === DisconnectReason.loggedOut) {
        console.error("Sessão encerrada no celular. Apague a pasta auth/ e rode de novo para ler o QR.");
        process.exit(1);
      }
      console.log("Conexão caiu, reconectando...");
      setTimeout(iniciar, 3000);
    }
  });

  // 1) Mensagens novas dos grupos de origem → site
  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    if (type !== "notify") return;
    for (const m of messages) {
      const jid = m.key.remoteJid ?? "";
      if (!jid.endsWith("@g.us") || m.key.fromMe) continue;
      const nome = grupos.get(jid);
      if (!nome || !ORIGEM.includes(nome)) continue; // ignora todo o resto

      const msg = m.message ?? {};
      const texto = msg.conversation ?? msg.extendedTextMessage?.text ?? msg.imageMessage?.caption ?? msg.videoMessage?.caption ?? "";
      const link = texto.match(LOJA)?.[0]?.replace(/[)\].,!?]+$/, ""); // mensagem sem link de loja é descartada
      if (!link) continue;

      if (vistos.has(link) && Date.now() - vistos.get(link) < 3 * 3600_000) continue;
      vistos.set(link, Date.now());

      const preco = texto.match(/R\$\s?\d[\d.]*,\d{2}/)?.[0];
      const cupom = texto.match(/cupom\s*(?:de desconto)?\s*[:\-]?\s*([A-Z0-9]{4,20})\b/i)?.[1];
      try {
        const r = await api("/api/ingest", { method: "POST", body: JSON.stringify({ link, preco, cupom, grupo: nome }) });
        const d = await r.json().catch(() => ({}));
        console.log(`[${nome}] ${link} → ${d.duplicado ? "duplicado" : d.id ? "na fila (" + d.id + ")" : "erro: " + (d.erro ?? r.status)}`);
      } catch (e) {
        console.error("Falha ao falar com o site:", e.message);
      }
    }
  });

  // 2) Posts aprovados → seus grupos de destino (o site controla o intervalo entre envios)
  if (DESTINO.length) {
    setInterval(async () => {
      try {
        const r = await api("/api/fila/proximo");
        const { item } = await r.json();
        if (!item) return;
        const png = Buffer.from(await (await api(`/api/fila/${item.id}/imagem`)).arrayBuffer());
        for (const nome of DESTINO) {
          const jid = [...grupos].find(([, n]) => n === nome)?.[0];
          if (!jid) continue;
          await sock.sendMessage(jid, { image: png, caption: item.texto });
          console.log(`Enviado "${item.nome}" para ${nome}`);
          await esperar(5000 + Math.random() * 10000); // pausa entre grupos
        }
        await api(`/api/fila/${item.id}/enviado`, { method: "POST" });
      } catch (e) {
        console.error("Erro no envio:", e.message);
      }
    }, 30_000);
  }
}

iniciar();
