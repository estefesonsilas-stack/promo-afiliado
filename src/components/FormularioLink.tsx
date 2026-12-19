"use client";

// Formulário da tela inicial: cola o link do produto, o servidor reconhece a loja
// e devolve o link de afiliado. Mercado Livre e Magalu pedem o link já gerado no portal.

import { useState } from "react";

type Resultado = { nomeLoja: string; linkAfiliado?: string; precisaLinkManual?: boolean };

export default function FormularioLink() {
  const [link, setLink] = useState("");
  const [linkManual, setLinkManual] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [copiado, setCopiado] = useState(false);

  // Cola o conteúdo da área de transferência (útil no celular)
  async function colar(alvo: "produto" | "manual") {
    try {
      const texto = (await navigator.clipboard.readText()).trim();
      if (alvo === "produto") setLink(texto);
      else setLinkManual(texto);
    } catch {
      setErro("Não consegui ler a área de transferência. Cole manualmente.");
    }
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setCopiado(false);
    setCarregando(true);
    try {
      const resp = await fetch("/api/link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: link, linkManual }),
      });
      const dados = await resp.json();
      if (!resp.ok) {
        setResultado(null);
        setErro(dados.erro ?? "Algo deu errado.");
      } else {
        setResultado(dados);
      }
    } catch {
      setErro("Sem conexão com o servidor. Tente de novo.");
    } finally {
      setCarregando(false);
    }
  }

  async function copiar() {
    if (!resultado?.linkAfiliado) return;
    await navigator.clipboard.writeText(resultado.linkAfiliado);
    setCopiado(true);
  }

  const campo =
    "min-w-0 flex-1 rounded-lg border border-gray-700 bg-gray-900 px-3 py-3 text-base text-white placeholder-gray-500 outline-none focus:border-emerald-500";
  const botaoColar = "rounded-lg border border-gray-700 px-3 text-sm text-gray-300 hover:bg-gray-800";

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-3">
      <label htmlFor="link" className="text-sm font-medium text-gray-300">
        Link do produto
      </label>
      <div className="flex gap-2">
        <input id="link" type="url" inputMode="url" autoComplete="off" placeholder="https://shopee.com.br/..."
          value={link} onChange={(e) => { setLink(e.target.value); setResultado(null); }} className={campo} />
        <button type="button" onClick={() => colar("produto")} className={botaoColar}>Colar</button>
      </div>

      {/* Mercado Livre e Magalu: campo para o link já gerado no portal da loja */}
      {resultado?.precisaLinkManual && (
        <div className="flex flex-col gap-2">
          <label htmlFor="manual" className="text-sm font-medium text-amber-300">
            {resultado.nomeLoja} não tem API: gere o link no portal de afiliados e cole aqui
          </label>
          <div className="flex gap-2">
            <input id="manual" type="url" inputMode="url" autoComplete="off" placeholder="Link de afiliado gerado"
              value={linkManual} onChange={(e) => setLinkManual(e.target.value)} className={campo} />
            <button type="button" onClick={() => colar("manual")} className={botaoColar}>Colar</button>
          </div>
        </div>
      )}

      <button type="submit" disabled={!link.trim() || carregando}
        className="rounded-lg bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-500 disabled:opacity-50">
        {carregando ? "Gerando..." : "Gerar link de afiliado"}
      </button>

      {erro && <p role="alert" className="rounded-lg bg-red-950 px-3 py-2 text-sm text-red-300">{erro}</p>}

      {resultado?.linkAfiliado && (
        <div role="status" className="flex flex-col gap-2 rounded-lg bg-emerald-950 px-3 py-3 text-sm text-emerald-200">
          <span className="font-medium">Link de afiliado · {resultado.nomeLoja}</span>
          <span className="break-all text-emerald-100">{resultado.linkAfiliado}</span>
          <button type="button" onClick={copiar} className="self-start rounded-md bg-emerald-700 px-3 py-1.5 text-white hover:bg-emerald-600">
            {copiado ? "Copiado!" : "Copiar link"}
          </button>
        </div>
      )}
    </form>
  );
}
