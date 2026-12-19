"use client";
// Menu de navegação no topo (no celular rola de lado).
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITENS = [
  { href: "/", nome: "Gerar post" },
  { href: "/fila", nome: "Fila" },
  { href: "/config", nome: "Configurar" },
];

export default function Menu() {
  const caminho = usePathname();
  if (caminho === "/login") return null;
  return (
    <nav className="sticky top-0 z-10 flex gap-1 overflow-x-auto border-b border-gray-800 bg-[#0b0f17]/95 px-3 py-2 backdrop-blur">
      <span className="mr-2 flex items-center px-2 font-bold text-white">Promo Afiliado</span>
      {ITENS.map((i) => (
        <Link key={i.href} href={i.href}
          className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm ${caminho === i.href ? "bg-emerald-700 text-white" : "text-gray-300 hover:bg-gray-800"}`}>
          {i.nome}
        </Link>
      ))}
    </nav>
  );
}
