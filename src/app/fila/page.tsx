"use client";

// Fila de aprovação: promoções recebidas (leitor de grupos / Telegram) com Aprovar, Editar e Descartar.
import { useCallback, useEffect, useState } from "react";

type Item = {
  id: string; status: "pendente" | "aprovado" | "enviado" | "descartado"; origem: string; grupoOrigem?: string;
  loja: string | null; nome: string; preco: number | null; precoAntigo: number | null; cupom: string;
  parcelamento: string; linkAfiliado: string; texto: string; criado: number;
};

const entrada = "w-full rounded-lg border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500";
const cores: Record<Item["status"], string> = {
  pendente: "bg-amber-900 text-amber-200", aprovado: "bg-emerald-900 text-emerald-200",
  enviado: "bg-sky-900 text-sky-200", descartado: "bg-gray-800 text-gray-400",
};
const fmt = (n: number | null) => (n == null ? "" : n.toFixed(2).replace(".", ","));

export default function Fila() {
  const [itens, setItens] = useState<Item[]>([]);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(true);

  const carregar = useCallback(async () => {
    const r = await fetch("/api/fila");
    const d = await r.json();
    if (!r.ok) setErro(d.erro ?? "Erro ao carregar."); else { setErro(""); setItens(d.itens); }
    setCarregando(false);
  }, []);

  useEffect(() => { carregar(); const t = setInterval(carregar, 20000); return () => clearInterval(t); }, [carregar]);

  async function agir(id: string, corpo: unknown): Promise<string | null> {
    const r = await fetch(`/api/fila/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
    const d = await r.json();
    if (!r.ok) return d.erro ?? "Erro.";
    setItens((lista) => lista.map((i) => (i.id === id ? d.item : i)));
    return null;
  }

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white">Fila de aprovação</h1>
        <button onClick={carregar} className="rounded-lg border border-gray-700 px-3 py-1.5 text-sm text-gray-300 hover:bg-gray-800">Atualizar</button>
      </div>
      {erro && <p className="rounded-lg bg-red-950 px-3 py-2 text-sm text-red-300">{erro}</p>}
      {!carregando && !erro && itens.length === 0 && <p className="text-sm text-gray-400">Nenhuma promoção por aqui ainda. Elas chegam pelo leitor de grupos.</p>}
      {itens.map((i) => <Cartao key={i.id} item={i} agir={agir} />)}
    </main>
  );
}

function Cartao({ item, agir }: { item: Item; agir: (id: string, c: unknown) => Promise<string | null> }) {
  const [editando, setEditando] = useState(false);
  const [msg, setMsg] = useState("");
  const [campos, setCampos] = useState({
    nome: item.nome, preco: fmt(item.preco), precoAntigo: fmt(item.precoAntigo), cupom: item.cupom,
    parcelamento: item.parcelamento, linkAfiliado: item.linkAfiliado,
  });
  const [texto, setTexto] = useState(item.texto);
  const aberto = item.status === "pendente";
  const mudar = (k: keyof typeof campos) => (e: React.ChangeEvent<HTMLInputElement>) => setCampos({ ...campos, [k]: e.target.value });

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-gray-800 bg-gray-950 p-4">
      <div className="flex items-center justify-between text-xs">
        <span className={`rounded-full px-2 py-0.5 ${cores[item.status]}`}>{item.status}</span>
        <span className="text-gray-500">{item.loja} · {item.grupoOrigem ?? item.origem} · {new Date(item.criado).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/api/fila/${item.id}/imagem`} alt="" loading="lazy" className="mx-auto max-h-80 rounded-xl" />

      {editando ? (
        <div className="flex flex-col gap-2">
          <input className={entrada} value={campos.nome} onChange={mudar("nome")} placeholder="Nome" aria-label="Nome" />
          <div className="grid grid-cols-2 gap-2">
            <input className={entrada} value={campos.preco} onChange={mudar("preco")} placeholder="Preço" aria-label="Preço" />
            <input className={entrada} value={campos.precoAntigo} onChange={mudar("precoAntigo")} placeholder="Preço antigo" aria-label="Preço antigo" />
            <input className={entrada} value={campos.cupom} onChange={mudar("cupom")} placeholder="Cupom" aria-label="Cupom" />
            <input className={entrada} value={campos.parcelamento} onChange={mudar("parcelamento")} placeholder="Parcelamento" aria-label="Parcelamento" />
          </div>
          <input className={entrada} value={campos.linkAfiliado} onChange={mudar("linkAfiliado")} placeholder="Link de afiliado" aria-label="Link de afiliado" />
          <button className="rounded-lg bg-gray-800 py-2 text-sm text-white" onClick={async () => {
            const e = await agir(item.id, { acao: "editar", campos });
            if (e) setMsg(e); else { setEditando(false); setMsg(""); }
          }}>Salvar edição (refaz o texto)</button>
        </div>
      ) : (
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} readOnly={!aberto} rows={8} className={entrada + " font-mono"} aria-label="Texto do post" />
      )}
      {!item.linkAfiliado && aberto && <p className="text-xs text-amber-300">Falta o link de afiliado (Mercado Livre/Magalu): toque em Editar e cole o link do portal.</p>}
      {msg && <p className="text-xs text-red-300">{msg}</p>}

      {aberto && !editando && (
        <div className="grid grid-cols-3 gap-2">
          <button className="rounded-lg bg-emerald-600 py-2 text-sm font-semibold text-white" onClick={async () => setMsg((await agir(item.id, { acao: "aprovar", texto })) ?? "")}>Aprovar</button>
          <button className="rounded-lg border border-gray-700 py-2 text-sm text-gray-200" onClick={() => setEditando(true)}>Editar</button>
          <button className="rounded-lg border border-red-900 py-2 text-sm text-red-300" onClick={() => agir(item.id, { acao: "descartar" })}>Descartar</button>
        </div>
      )}
      {item.status === "aprovado" && <p className="text-xs text-emerald-300">Aprovado: o leitor envia ao seu grupo no próximo intervalo.</p>}
    </article>
  );
}
