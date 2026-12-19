// Armazenamento gratuito: Upstash Redis (plano free) pela API REST, sem biblioteca extra.
// Variáveis: UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN
// (a integração do Vercel Marketplace usa KV_REST_API_URL e KV_REST_API_TOKEN; os dois funcionam).

const url = () => process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const token = () => process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

export const temRedis = () => Boolean(url() && token());

/** Executa um comando Redis, por exemplo redis("SET", "chave", "valor"). */
export async function redis<T = unknown>(...comando: (string | number)[]): Promise<T> {
  if (!temRedis()) throw new Error("Armazenamento não configurado (faltam as variáveis do Upstash Redis).");
  const resp = await fetch(url()!, {
    method: "POST",
    headers: { Authorization: `Bearer ${token()}` },
    body: JSON.stringify(comando),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  const json = (await resp.json()) as { result?: T; error?: string };
  if (json.error) throw new Error(`Redis: ${json.error}`);
  return json.result as T;
}
