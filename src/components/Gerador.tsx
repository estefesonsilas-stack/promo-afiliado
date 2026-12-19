"use client";

// Modo link completo: cola o link → link de afiliado → dados do produto (editáveis)
// → texto + imagem → copiar, baixar e compartilhar.

import { useState } from "react";

type Campos = { nome: string; preco: string; precoAntigo: string; cupom: string; parcelamento: string; imagem: string };
const VAZIO: Campos = { nome: "", preco: "", precoAntigo: "", cupom: "", parcelamento: "", imagem: "" };

const entrada = "w-full rounded-lg border border-gray-700 bg-gray-900 px-3 py-2.5 text-base text-white placeholder-gray-500 outline-none focus:border-emerald-500";
const botao = "rounded-lg border border-gray-700 px-3 py-2 text-sm text-gray-200 hover:bg-gray-800";
const fmt = (n: number | null) => (n == null ? "" : n.toFixed(2).replace(".", ","));

export default function Gerador() {
  const [link, setLink] = useState("");
  const [manual, setManual] = useState("");
  const [precisaManual, setPrecisaManual] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState("");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [loja, setLoja] = useState("");
  const [linkAfiliado, setLinkAfiliado] = useState("");
  const [c, setC] = useState<Campos>(VAZIO);
  const [pronto, setPronto] = useState(false);
  const [texto, setTexto] = useState("");
  const [imgUrl, setImgUrl] = useState("");
  const [copiado, setCopiado] = useState(false);

  const mudar = (k: keyof Campos) => (e: React.ChangeEvent<HTMLInputElement>) => setC({ ...c, [k]: e.target.value });

  async function colar(alvo: "produto" | "manual") {
    try {
      const t = (await navigator.clipboard.readText()).trim();
      if (alvo === "produto") setLink(t); else setManual(t);
    } catch { setErro("Não consegui ler a área de transferência. Cole manualmente."); }
  }

  const post = async (url: string, corpo: unknown) => {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
    return r;
  };

  async function gerar(e: React.FormEvent) {
    e.preventDefault();
    setErro(""); setAviso(""); setPronto(false);
    setOcupado("Gerando...");
    try {
      const r = await post("/api/link", { url: link, linkManual: manual });
      const d = await r.json();
      if (!r.ok) return setErro(d.erro ?? "Algo deu errado.");
      setLoja(d.loja);
      if (d.precisaLinkManual) { setPrecisaManual(d.nomeLoja); return; }
      setPrecisaManual(null);
      setLinkAfiliado(d.linkAfiliado);

      // dados do produto (podem vir vazios se a loja bloquear a leitura)
      const rp = await post("/api/produto", { url: d.paginaProduto });
      const p = rp.ok ? await rp.json() : {};
      setC({ ...VAZIO, nome: p.nome ?? "", preco: fmt(p.preco ?? null), precoAntigo: fmt(p.precoAntigo ?? null), imagem: p.imagem ?? "" });
      if (!p.nome || p.preco == null) setAviso("A loja bloqueou parte da leitura. Confira e preencha nome e preço.");
      setPronto(true);
    } catch { setErro("Sem conexão com o servidor. Tente de novo."); }
    finally { setOcupado(""); }
  }

  async function montar() {
    setErro(""); setOcupado("Montando post...");
    try {
      const rt = await post("/api/post", { ...c, link: linkAfiliado, loja });
      setTexto((await rt.json()).texto);
      const ri = await post("/api/imagem", c);
      if (!ri.ok) throw new Error();
      if (imgUrl) URL.revokeObjectURL(imgUrl);
      setImgUrl(URL.createObjectURL(await ri.blob()));
    } catch { setErro("Não consegui montar o post. Confira os campos."); }
    finally { setOcupado(""); }
  }

  // Troca a foto da loja pela imagem enviada pelo usuário (ex.: imagem humana gerada no ChatGPT)
  function trocarFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const arq = e.target.files?.[0];
    if (!arq) return;
    const leitor = new FileReader();
    leitor.onload = () => setC((x) => ({ ...x, imagem: String(leitor.result) }));
    leitor.readAsDataURL(arq);
  }

  async function copiar() {
    await navigator.clipboard.writeText(texto);
    setCopiado(true); setTimeout(() => setCopiado(false), 2000);
  }

  async function arquivo(): Promise<File> {
    const blob = await (await fetch(imgUrl)).blob();
    return new File([blob], "promo.png", { type: "image/png" });
  }

  async function baixar() {
    const a = document.createElement("a");
    a.href = imgUrl; a.download = "promo.png"; a.click();
  }

  // Compartilhamento nativo do celular (abre a lista com o WhatsApp). No computador, copia o texto.
  async function compartilhar() {
    const f = await arquivo();
    if (navigator.canShare?.({ files: [f] })) {
      await navigator.share({ files: [f], text: texto }).catch(() => undefined);
    } else if (navigator.share) {
      await navigator.share({ text: texto }).catch(() => undefined);
    } else {
      await copiar(); setAviso("Compartilhar só funciona no celular. Copiei o texto; baixe a imagem.");
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={gerar} noValidate className="flex flex-col gap-3 rounded-2xl border border-gray-800 bg-gray-950 p-4">
        <label htmlFor="link" className="text-sm font-medium text-gray-300">Link do produto</label>
        <div className="flex gap-2">
          <input id="link" type="url" inputMode="url" autoComplete="off" placeholder="https://shopee.com.br/..." value={link}
            onChange={(e) => { setLink(e.target.value); setPrecisaManual(null); }} className={entrada} />
          <button type="button" onClick={() => colar("produto")} className={botao}>Colar</button>
        </div>
        {precisaManual && (
          <div className="flex flex-col gap-2">
            <label htmlFor="manual" className="text-sm font-medium text-amber-300">
              {precisaManual} não tem API: gere o link no portal de afiliados e cole aqui
            </label>
            <div className="flex gap-2">
              <input id="manual" type="url" inputMode="url" autoComplete="off" placeholder="Link de afiliado gerado" value={manual}
                onChange={(e) => setManual(e.target.value)} className={entrada} />
              <button type="button" onClick={() => colar("manual")} className={botao}>Colar</button>
            </div>
          </div>
        )}
        <button type="submit" disabled={!link.trim() || !!ocupado}
          className="rounded-lg bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-500 disabled:opacity-50">
          {ocupado || "Gerar link de afiliado"}
        </button>
      </form>

      {erro && <p role="alert" className="rounded-lg bg-red-950 px-3 py-2 text-sm text-red-300">{erro}</p>}
      {aviso && <p role="status" className="rounded-lg bg-amber-950 px-3 py-2 text-sm text-amber-200">{aviso}</p>}

      {pronto && (
        <section className="flex flex-col gap-3 rounded-2xl border border-gray-800 bg-gray-950 p-4">
          <p className="break-all text-xs text-emerald-300">Link de afiliado: {linkAfiliado}</p>
          <input placeholder="Nome do produto" value={c.nome} onChange={mudar("nome")} className={entrada} aria-label="Nome do produto" />
          <div className="grid grid-cols-2 gap-2">
            <input placeholder="Preço (79,90)" inputMode="decimal" value={c.preco} onChange={mudar("preco")} className={entrada} aria-label="Preço" />
            <input placeholder="Preço antigo" inputMode="decimal" value={c.precoAntigo} onChange={mudar("precoAntigo")} className={entrada} aria-label="Preço antigo" />
            <input placeholder="Cupom" value={c.cupom} onChange={mudar("cupom")} className={entrada} aria-label="Cupom" />
            <input placeholder="Parcelamento (ex.: 10x de R$ 8)" value={c.parcelamento} onChange={mudar("parcelamento")} className={entrada} aria-label="Parcelamento" />
          </div>
          <label className="text-sm text-gray-400">
            Trocar a foto pela sua imagem (opcional)
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={trocarFoto} className="mt-1 block w-full text-sm" />
          </label>
          {c.imagem.startsWith("data:") && <p className="text-xs text-emerald-300">Usando a sua imagem enviada.</p>}
          <button onClick={montar} disabled={!!ocupado || !c.nome}
            className="rounded-lg bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-500 disabled:opacity-50">
            {ocupado || "Montar post"}
          </button>
        </section>
      )}

      {texto && imgUrl && (
        <section className="flex flex-col gap-3 rounded-2xl border border-gray-800 bg-gray-950 p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imgUrl} alt="Arte do post" className="mx-auto max-h-[28rem] rounded-xl" />
          <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={10} className={entrada + " font-mono text-sm"} aria-label="Texto do post" />
          <div className="grid grid-cols-3 gap-2">
            <button onClick={copiar} className={botao}>{copiado ? "Copiado!" : "Copiar texto"}</button>
            <button onClick={baixar} className={botao}>Baixar imagem</button>
            <button onClick={compartilhar} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-500">Compartilhar</button>
          </div>
          <button onClick={montar} className="text-sm text-gray-400 underline">Sortear outra variação do texto</button>
        </section>
      )}
    </div>
  );
}
