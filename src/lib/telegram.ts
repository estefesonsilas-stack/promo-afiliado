// Funções simples para falar com a API do Telegram (sem biblioteca).

const base = () => `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}`;
export const LIMITE_LEGENDA = 1024; // o Telegram corta legendas de foto acima disso

export const telegramConfigurado = () => Boolean(process.env.TELEGRAM_BOT_TOKEN);

export async function enviarTexto(chatId: number | string, texto: string, botoes?: { texto: string; dado: string }[]) {
  await fetch(`${base()}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: texto.slice(0, 4096),
      disable_web_page_preview: true,
      reply_markup: botoes ? { inline_keyboard: [botoes.map((b) => ({ text: b.texto, callback_data: b.dado }))] } : undefined,
    }),
  });
}

/** Envia a imagem; se o texto couber na legenda vai junto, senão segue em mensagem separada. */
export async function enviarFoto(chatId: number | string, png: ArrayBuffer, legenda: string) {
  const cabeNaLegenda = legenda.length <= LIMITE_LEGENDA;
  const form = new FormData();
  form.set("chat_id", String(chatId));
  form.set("photo", new Blob([png], { type: "image/png" }), "post.png");
  if (cabeNaLegenda) form.set("caption", legenda);
  await fetch(`${base()}/sendPhoto`, { method: "POST", body: form });
  if (!cabeNaLegenda) await enviarTexto(chatId, legenda);
}

export async function responderCallback(id: string, texto: string) {
  await fetch(`${base()}/answerCallbackQuery`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ callback_query_id: id, text: texto }),
  });
}
