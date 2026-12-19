// Gera a arte do post (Template de Stories) com next/og (Satori), sem custo.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import type { StoryCfg } from "./config";
import { brl } from "./copy";
import { fotoPermitida } from "./lojas";

export type EntradaImagem = {
  nome: string;
  preco: number | null;
  precoAntigo: number | null;
  cupom: string;
  imagem: string; // https de uma loja ou data: enviada pelo usuário
};

let fontes: { name: string; data: Buffer; weight: 400 | 700; style: "normal" }[] | null = null;
async function carregarFontes() {
  if (!fontes) {
    const dir = path.join(process.cwd(), "src/assets");
    fontes = [
      { name: "Inter", data: await readFile(path.join(dir, "inter-latin-400-normal.woff")), weight: 400, style: "normal" },
      { name: "Inter", data: await readFile(path.join(dir, "inter-latin-700-normal.woff")), weight: 700, style: "normal" },
    ];
  }
  return fontes;
}

/** formato "story" = 1080x1920 (vertical); "feed" = 1080x1350. */
export async function gerarImagem(p: EntradaImagem, cfg: StoryCfg, formato: "story" | "feed" = "story") {
  const W = 1080;
  const H = formato === "story" ? 1920 : 1350;
  const foto = p.imagem && fotoPermitida(p.imagem, true) ? p.imagem : "";
  const antigo = p.precoAntigo != null && p.precoAntigo !== p.preco ? brl(p.precoAntigo) : "";
  const expandido = cfg.layout === "expandido";
  const engajamento = cfg.layout === "engajamento";

  return new ImageResponse(
    (
      <div
        style={{
          width: W, height: H, display: "flex", flexDirection: "column", padding: 56, fontFamily: "Inter",
          backgroundImage: `linear-gradient(160deg, ${cfg.corA}, ${cfg.corB})`,
        }}
      >
        {engajamento ? (
          <div style={{ display: "flex", justifyContent: "center", color: "#fff", fontSize: 76, fontWeight: 700, padding: "20px 0 36px", textAlign: "center" }}>
            {cfg.manchete}
          </div>
        ) : (
          !expandido && (
            <div style={{ display: "flex", justifyContent: "center", color: "#fff", fontSize: 44, fontWeight: 700, padding: "0 0 32px", letterSpacing: 4 }}>
              {cfg.marca}
            </div>
          )
        )}

        {/* cartão branco com o produto */}
        <div style={{ display: "flex", flexDirection: "column", flex: 1, background: "#fff", borderRadius: 48, padding: 40, alignItems: "center" }}>
          <div style={{ display: "flex", flex: expandido ? 5 : 3, width: "100%", alignItems: "center", justifyContent: "center", background: "#f3f4f6", borderRadius: 32, overflow: "hidden" }}>
            {foto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={foto} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
            ) : (
              <div style={{ display: "flex", fontSize: 56, color: "#9ca3af" }}>SEM FOTO</div>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 2, justifyContent: "center", width: "100%" }}>
            <div style={{ display: "flex", fontSize: 46, fontWeight: 700, color: "#111827", textAlign: "center", lineClamp: 3, marginTop: 24 }}>
              {p.nome || "Produto em promoção"}
            </div>
            {antigo && <div style={{ display: "flex", fontSize: 38, color: "#6b7280", textDecoration: "line-through", marginTop: 14 }}>{antigo}</div>}
            {p.preco != null && <div style={{ display: "flex", fontSize: 104, fontWeight: 700, color: cfg.corA, marginTop: 4 }}>{brl(p.preco)}</div>}
            {p.cupom && (
              <div style={{ display: "flex", marginTop: 14, padding: "10px 32px", borderRadius: 999, background: "#fef3c7", color: "#92400e", fontSize: 38, fontWeight: 700 }}>
                CUPOM: {p.cupom}
              </div>
            )}
          </div>
        </div>

        {/* faixa de chamada */}
        <div style={{ display: "flex", justifyContent: "center", marginTop: 32, padding: "28px 0", borderRadius: 999, background: "#111827", color: "#fff", fontSize: 50, fontWeight: 700, letterSpacing: 3 }}>
          {cfg.faixa}
        </div>
      </div>
    ),
    { width: W, height: H, fonts: await carregarFontes() },
  );
}
