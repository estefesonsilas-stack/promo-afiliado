// Configurações do usuário: Texto de Disparo e Template de Stories (guardadas no Redis).
import type { Loja } from "./lojas";
import { redis, temRedis } from "./redis";

export type TextoCfg = {
  emojiTitulo: string;  // vários separados por espaço: um é sorteado a cada post
  chamada: string;      // uma por linha: uma é sorteada a cada post
  emojiAntes: string;
  emojiDepois: string;
  rodape: string;
  avancado: boolean;    // liga o texto livre
  textoLivre: string;   // variações separadas por uma linha com ---
};

export type StoryCfg = {
  layout: "padrao" | "expandido" | "engajamento";
  corA: string;
  corB: string;
  marca: string;        // nome que aparece no topo da arte
  faixa: string;        // texto da faixa de baixo
  manchete: string;     // só no layout Engajamento
};

export type Config = {
  texto: TextoCfg;
  porLoja: Partial<Record<Loja, Partial<TextoCfg>>>; // substitui o modelo geral numa loja
  story: StoryCfg;
};

export const CONFIG_PADRAO: Config = {
  texto: {
    emojiTitulo: "🔥 ⚡ 🛒",
    chamada: "Link p/ comprar:\nGaranta o seu aqui:",
    emojiAntes: "💰",
    emojiDepois: "✅",
    rodape: "⚠️ Promoção sujeita a alteração de preço e estoque. Link de afiliado.",
    avancado: false,
    textoLivre:
      "🔥 {produto}\n\nDe {precoAntigo} por {preco}\n{parcelamento}\n🎟️ Cupom: {cupom}\n\n👉 {link}\n\n⚠️ Promoção sujeita a alteração. Link de afiliado.",
  },
  porLoja: {},
  story: {
    layout: "padrao",
    corA: "#7c3aed",
    corB: "#ec4899",
    marca: "PROMOÇÕES",
    faixa: "COMPRE PELO LINK",
    manchete: "ACHADO DO DIA",
  },
};

/** Lê a configuração salva; sem Redis ou sem nada salvo, usa o padrão. */
export async function getConfig(): Promise<Config> {
  if (!temRedis()) return CONFIG_PADRAO;
  try {
    const bruto = await redis<string | null>("GET", "config");
    if (!bruto) return CONFIG_PADRAO;
    const salvo = JSON.parse(bruto) as Partial<Config>;
    return {
      texto: { ...CONFIG_PADRAO.texto, ...salvo.texto },
      porLoja: salvo.porLoja ?? {},
      story: { ...CONFIG_PADRAO.story, ...salvo.story },
    };
  } catch {
    return CONFIG_PADRAO;
  }
}

export async function salvarConfig(cfg: Config): Promise<void> {
  await redis("SET", "config", JSON.stringify(cfg));
}
