import Gerador from "@/components/Gerador";

// Tela inicial (modo link): cola o link do produto e recebe o post pronto.
export default function Inicio() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-5 px-4 py-6">
      <p className="text-sm text-gray-400">
        Cole o link de um produto da Shopee, Amazon, Mercado Livre ou Magalu para montar o post do grupo.
      </p>
      <Gerador />
    </main>
  );
}
