import type { Metadata, Viewport } from "next";
import "./globals.css";
import Menu from "@/components/Menu";

// Título e descrição que aparecem na aba do navegador e ao compartilhar o link do site
export const metadata: Metadata = {
  title: "Promo Afiliado",
  description: "Transforma promoções em posts prontos para o grupo de WhatsApp.",
};

// Garante que o site se ajuste à largura do celular
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b0f17",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased"><Menu />{children}</body>
    </html>
  );
}
