"use client";
import { useState } from "react";

export default function Login() {
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    const r = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ senha }) });
    if (r.ok) window.location.href = "/";
    else setErro((await r.json()).erro ?? "Erro ao entrar.");
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-4 px-5">
      <h1 className="text-2xl font-bold text-white">Promo Afiliado</h1>
      <form onSubmit={entrar} className="flex flex-col gap-3">
        <input type="password" autoFocus autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="Senha" value={senha} onChange={(e) => setSenha(e.target.value)}
          className="rounded-lg border border-gray-700 bg-gray-900 px-3 py-3 text-white outline-none focus:border-emerald-500" />
        <button className="rounded-lg bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-500">Entrar</button>
        {erro && <p className="text-sm text-red-300">{erro}</p>}
      </form>
    </main>
  );
}
