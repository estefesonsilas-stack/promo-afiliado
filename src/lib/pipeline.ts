// Pega um link recebido (leitor de grupos) e coloca um post pronto na fila de aprovação.
import { resolverAfiliado } from "./afiliado";
import { lerPreco } from "./copy";
import { criarItem, registrarVisto, type Item } from "./fila";
import { lerUrl } from "./lojas";
import { obterProduto } from "./produto";
import { enviarFoto, enviarTexto, telegramConfigurado } from "./telegram";
import { gerarImagem } from "./imagem";
import { getConfig } from "./config";

export async function enfileirarLink(entrada: {
  link: string; preco?: string; cupom?: string; grupo?: string; origem: Item["origem"];
}): Promise<{ item?: Item; duplicado?: boolean; erro?: string }> {
  const url = lerUrl(entrada.link);
  if (!url) return { erro: "link inválido" };

  // mesmo produto visto duas vezes em poucas horas gera um só post
  if (!(await registrarVisto(entrada.link))) return { duplicado: true };

  const r = await resolverAfiliado(entrada.link);
  if (!r.ok) return { erro: r.erro };

  // No modo grupos, a promoção original vem com o link de OUTRA pessoa: aqui só usamos o
  // link gerado por nós (Shopee/Amazon). Mercado Livre/Magalu ficam sem link até você colar.
  const dados = await obterProduto(r.final, r.loja);
  const item = await criarItem({
    origem: entrada.origem,
    grupoOrigem: entrada.grupo,
    loja: r.loja,
    linkOriginal: entrada.link,
    linkAfiliado: r.linkAfiliado ?? "",
    nome: dados.nome,
    preco: lerPreco(entrada.preco) ?? dados.preco,
    precoAntigo: dados.precoAntigo,
    parcelamento: "",
    cupom: (entrada.cupom ?? "").toUpperCase(),
    imagem: dados.imagem,
  });

  await avisarTelegram(item).catch(() => undefined);
  return { item };
}

/** Manda o post para o dono no Telegram, com botões Aprovar / Descartar. */
async function avisarTelegram(item: Item) {
  const dono = process.env.TELEGRAM_OWNER_ID;
  if (!dono || !telegramConfigurado()) return;
  const cfg = await getConfig();
  const png = await (await gerarImagem(item, cfg.story)).arrayBuffer();
  await enviarFoto(dono, png, "📥 Nova promoção na fila");
  await enviarTexto(dono, item.texto, [
    { texto: "✅ Aprovar", dado: `ap:${item.id}` },
    { texto: "🗑 Descartar", dado: `ds:${item.id}` },
  ]);
}
