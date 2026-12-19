"use client";

// Configurar: Texto de Disparo (geral e por loja) e Template de Stories, com pré-visualização.
import { useCallback, useEffect, useState } from "react";

type TextoCfg = { emojiTitulo: string; chamada: string; emojiAntes: string; emojiDepois: string; rodape: string; avancado: boolean; textoLivre: string };
type StoryCfg = { layout: "padrao" | "expandido" | "engajamento"; corA: string; corB: string; marca: string; faixa: string; manchete: string };
type Config = { texto: TextoCfg; porLoja: Record<string, Partial<TextoCfg>>; story: StoryCfg };

const LOJAS = [["shopee", "Shopee"], ["amazon", "Amazon"], ["mercadolivre", "Mercado Livre"], ["magalu", "Magalu"]] as const;
const entrada = "w-full rounded-lg border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500";
const AMOSTRA = { nome: "Fone de Ouvido Bluetooth Sem Fio", preco: "79,90", precoAntigo: "149,90", cupom: "PROMO30", parcelamento: "ou 10x de R$ 7,99", link: "https://exemplo.com/oferta" };

export default function Configurar() {
  const [cfg, setCfg] = useState<Config | null>(null);
  const [podeSalvar, setPodeSalvar] = useState(true);
  const [loja, setLoja] = useState<string>("geral");
  const [msg, setMsg] = useState("");
  const [previaTexto, setPreviaTexto] = useState("");
  const [previaImg, setPreviaImg] = useState("");

  useEffect(() => {
    fetch("/api/config").then((r) => r.json()).then((d) => { setCfg(d.config); setPodeSalvar(d.salvarDisponivel); });
  }, []);

  const previa = useCallback(async (c: Config) => {
    const rt = await fetch("/api/post", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...AMOSTRA, loja: loja === "geral" ? null : loja }) });
    setPreviaTexto((await rt.json()).texto);
    const ri = await fetch("/api/imagem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...AMOSTRA, story: c.story }) });
    if (ri.ok) setPreviaImg(URL.createObjectURL(await ri.blob()));
  }, [loja]);

  useEffect(() => { if (cfg) previa(cfg); /* só ao abrir ou trocar a loja; depois pelo botão */ }, [loja, !!cfg]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!cfg) return <main className="p-6 text-gray-400">Carregando...</main>;

  // campos do texto: o da loja escolhida (ou o geral)
  const t: TextoCfg = loja === "geral" ? cfg.texto : { ...cfg.texto, ...cfg.porLoja[loja] };
  const setT = (parcial: Partial<TextoCfg>) =>
    setCfg(loja === "geral" ? { ...cfg, texto: { ...cfg.texto, ...parcial } } : { ...cfg, porLoja: { ...cfg.porLoja, [loja]: { ...cfg.porLoja[loja], ...parcial } } });
  const setS = (parcial: Partial<StoryCfg>) => setCfg({ ...cfg, story: { ...cfg.story, ...parcial } });

  async function salvar() {
    const r = await fetch("/api/config", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cfg) });
    setMsg(r.ok ? "Salvo!" : (await r.json()).erro);
    if (r.ok) previa(cfg!);
  }

  const campo = (rotulo: string, k: keyof TextoCfg, dica?: string) => (
    <label className="flex flex-col gap-1 text-sm text-gray-300">{rotulo}
      <input className={entrada} value={String(t[k])} onChange={(e) => setT({ [k]: e.target.value })} />
      {dica && <span className="text-xs text-gray-500">{dica}</span>}
    </label>
  );

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-5 px-4 py-6">
      {!podeSalvar && <p className="rounded-lg bg-amber-950 px-3 py-2 text-sm text-amber-200">Sem o Upstash Redis configurado dá para testar, mas não para salvar.</p>}

      <section className="flex flex-col gap-3 rounded-2xl border border-gray-800 bg-gray-950 p-4">
        <h2 className="font-bold text-white">Texto de Disparo</h2>
        <label className="flex flex-col gap-1 text-sm text-gray-300">Modelo
          <select className={entrada} value={loja} onChange={(e) => setLoja(e.target.value)}>
            <option value="geral">Geral (todas as lojas)</option>
            {LOJAS.map(([id, nome]) => <option key={id} value={id}>Só {nome}</option>)}
          </select>
        </label>
        {campo("Emoji do título", "emojiTitulo", "Vários separados por espaço: um é sorteado a cada post.")}
        <label className="flex flex-col gap-1 text-sm text-gray-300">Chamada para o clique
          <textarea className={entrada} rows={2} value={t.chamada} onChange={(e) => setT({ chamada: e.target.value })} />
          <span className="text-xs text-gray-500">Uma por linha: uma é sorteada a cada post.</span>
        </label>
        <div className="grid grid-cols-2 gap-2">{campo("Emoji antes do preço", "emojiAntes")}{campo("Emoji depois do preço", "emojiDepois")}</div>
        {campo("Rodapé", "rodape")}
        <label className="flex items-center gap-2 text-sm text-gray-300">
          <input type="checkbox" checked={t.avancado} onChange={(e) => setT({ avancado: e.target.checked })} /> Modo avançado (texto livre)
        </label>
        {t.avancado && (
          <label className="flex flex-col gap-1 text-sm text-gray-300">Texto livre
            <textarea className={entrada + " font-mono"} rows={9} value={t.textoLivre} onChange={(e) => setT({ textoLivre: e.target.value })} />
            <span className="text-xs text-gray-500">Campos: {"{produto} {preco} {precoAntigo} {parcelamento} {cupom} {link}"}. Linhas com campo vazio somem. Separe variações com uma linha ---</span>
          </label>
        )}
        {loja !== "geral" && cfg.porLoja[loja] && (
          <button className="self-start text-xs text-gray-400 underline" onClick={() => { const p = { ...cfg.porLoja }; delete p[loja]; setCfg({ ...cfg, porLoja: p }); }}>
            Remover o modelo desta loja (volta a usar o geral)
          </button>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-gray-800 bg-gray-950 p-4">
        <h2 className="font-bold text-white">Template de Stories</h2>
        <label className="flex flex-col gap-1 text-sm text-gray-300">Layout
          <select className={entrada} value={cfg.story.layout} onChange={(e) => setS({ layout: e.target.value as StoryCfg["layout"] })}>
            <option value="padrao">Padrão</option><option value="expandido">Expandido</option><option value="engajamento">Engajamento</option>
          </select>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-sm text-gray-300">Cor 1<input type="color" className="h-10 w-full rounded" value={cfg.story.corA} onChange={(e) => setS({ corA: e.target.value })} /></label>
          <label className="flex flex-col gap-1 text-sm text-gray-300">Cor 2<input type="color" className="h-10 w-full rounded" value={cfg.story.corB} onChange={(e) => setS({ corB: e.target.value })} /></label>
        </div>
        <label className="flex flex-col gap-1 text-sm text-gray-300">Nome no topo<input className={entrada} value={cfg.story.marca} onChange={(e) => setS({ marca: e.target.value })} /></label>
        <label className="flex flex-col gap-1 text-sm text-gray-300">Manchete (layout Engajamento)<input className={entrada} value={cfg.story.manchete} onChange={(e) => setS({ manchete: e.target.value })} /></label>
        <label className="flex flex-col gap-1 text-sm text-gray-300">Faixa de baixo<input className={entrada} value={cfg.story.faixa} onChange={(e) => setS({ faixa: e.target.value })} /></label>
      </section>

      <div className="flex gap-2">
        <button onClick={salvar} className="flex-1 rounded-lg bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-500">Salvar</button>
        <button onClick={() => previa(cfg)} className="rounded-lg border border-gray-700 px-4 text-sm text-gray-200">Atualizar prévia</button>
      </div>
      {msg && <p className="text-sm text-emerald-300">{msg}</p>}

      <section className="flex flex-col gap-3 rounded-2xl border border-gray-800 bg-gray-950 p-4">
        <h2 className="font-bold text-white">Pré-visualização</h2>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {previaImg && <img src={previaImg} alt="Prévia da arte" className="mx-auto max-h-96 rounded-xl" />}
        <pre className="whitespace-pre-wrap rounded-lg bg-gray-900 p-3 text-sm text-gray-200">{previaTexto}</pre>
      </section>
    </main>
  );
}
