// POST /api/imagem → PNG da arte do post. Aceita foto da loja (https) ou foto enviada (data:).
import { getConfig, type StoryCfg } from "@/lib/config";
import { lerPreco } from "@/lib/copy";
import { gerarImagem } from "@/lib/imagem";

export const maxDuration = 30;

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const cfg = await getConfig();
  // a tela de configuração pode mandar o visual ainda não salvo, para a prévia
  const story = { ...cfg.story, ...((b.story as Partial<StoryCfg>) ?? {}) };
  return gerarImagem(
    {
      nome: String(b.nome ?? ""), preco: lerPreco(b.preco as string), precoAntigo: lerPreco(b.precoAntigo as string),
      cupom: String(b.cupom ?? "").toUpperCase(), imagem: String(b.imagem ?? ""),
    },
    story,
    b.formato === "feed" ? "feed" : "story",
  );
}
