import FormularioLink from "@/components/FormularioLink";

// Tela inicial (modo link): campo para colar o link do produto.
export default function Inicio() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center gap-8 px-5 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-white">Promo Afiliado</h1>
        <p className="text-sm text-gray-400">
          Cole o link de um produto da Shopee, Amazon, Mercado Livre ou Magalu para montar o post do
          grupo.
        </p>
      </header>

      <section className="rounded-2xl border border-gray-800 bg-gray-950 p-5">
        <FormularioLink />
      </section>

      <footer className="text-center text-xs text-gray-600">Etapa 2 · link de afiliado</footer>
    </main>
  );
}
