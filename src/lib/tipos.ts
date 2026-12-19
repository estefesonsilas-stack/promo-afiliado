// Tipos compartilhados entre o site, o bot do Telegram e a fila.
import type { Loja } from "./lojas";

/** Dados lidos da página da loja (todos opcionais: a loja pode bloquear a leitura). */
export type DadosProduto = {
  nome: string;
  preco: number | null;
  precoAntigo: number | null;
  imagem: string;
};

/** Tudo que o texto e a imagem do post precisam. */
export type Produto = DadosProduto & {
  parcelamento: string;
  cupom: string;
  link: string;
  loja: Loja | null;
};
