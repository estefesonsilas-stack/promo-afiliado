// Senha única do site. O cookie guarda um hash da senha (nunca a senha em si).
export const NOME_COOKIE = "promo_auth";

export async function hashSenha(senha: string): Promise<string> {
  const dados = new TextEncoder().encode(`${senha}|promo-afiliado`);
  const h = await crypto.subtle.digest("SHA-256", dados);
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
