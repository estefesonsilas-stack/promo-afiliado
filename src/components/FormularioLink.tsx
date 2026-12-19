"use client";

// Formulário da tela inicial: o usuário cola o link do produto.
// Nesta etapa (1) ele só confere se o texto é um link válido.
// Nas próximas etapas o link vai ser enviado ao servidor para virar post.

import { useState } from "react";

export default function FormularioLink() {
  const [link, setLink] = useState("");
  const [mensagem, setMensagem] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  // Cola o conteúdo da área de transferência (útil no celular)
  async function colar() {
    try {
      const texto = await navigator.clipboard.readText();
      setLink(texto.trim());
    } catch {
      setMensagem({ tipo: "erro", texto: "Não consegui ler a área de transferência. Cole manualmente." });
    }
  }

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const valor = link.trim();

    // Confere se é um endereço http(s) de verdade
    try {
      const url = new URL(valor);
      if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error();
      setMensagem({
        tipo: "ok",
        texto: `Link recebido (${url.hostname}). A geração do post chega nas próximas etapas.`,
      });
    } catch {
      setMensagem({ tipo: "erro", texto: "Isso não parece um link. Ele deve começar com https://" });
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-3">
      <label htmlFor="link" className="text-sm font-medium text-gray-300">
        Link do produto
      </label>
      <div className="flex gap-2">
        <input
          id="link"
          type="url"
          inputMode="url"
          autoComplete="off"
          placeholder="https://shopee.com.br/..."
          value={link}
          onChange={(e) => setLink(e.target.value)}
          className="min-w-0 flex-1 rounded-lg border border-gray-700 bg-gray-900 px-3 py-3 text-base text-white placeholder-gray-500 outline-none focus:border-emerald-500"
        />
        <button
          type="button"
          onClick={colar}
          className="rounded-lg border border-gray-700 px-3 text-sm text-gray-300 hover:bg-gray-800"
        >
          Colar
        </button>
      </div>
      <button
        type="submit"
        className="rounded-lg bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
        disabled={!link.trim()}
      >
        Gerar post
      </button>

      {mensagem && (
        <p
          role="status"
          className={`rounded-lg px-3 py-2 text-sm ${
            mensagem.tipo === "ok" ? "bg-emerald-950 text-emerald-300" : "bg-red-950 text-red-300"
          }`}
        >
          {mensagem.texto}
        </p>
      )}
    </form>
  );
}
