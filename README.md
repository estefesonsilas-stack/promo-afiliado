# Promo Afiliado

App gratuito que transforma promoções em posts prontos para um grupo de WhatsApp de afiliado
(link de afiliado + texto + imagem no layout).

Stack: Next.js (App Router) + TypeScript + Tailwind, hospedado no Vercel. Sem serviços pagos.

## Andamento

- [x] Etapa 1 — Projeto base e publicação (tela inicial com campo para colar o link)
- [x] Etapa 2 — Reconhecer a loja e gerar o link de afiliado
- [ ] Etapa 3 — Dados do produto (nome, preço, foto)
- [ ] Etapa 4 — Copy por modelos (Texto de Disparo)
- [ ] Etapa 5 — Imagem no layout (Template de Stories)
- [ ] Etapa 6 — Prévia e compartilhamento
- [ ] Bot do Telegram
- [ ] Etapa 7 — Leitor de grupos (local)
- [ ] Etapa 8 — Fila de aprovação
- [ ] Etapa 9 — Abrir para outras pessoas

## Rodar no computador

Precisa do Node.js 20 ou mais novo.

```bash
npm install
npm run dev
```

Depois abra http://localhost:3000.

## Publicar no Vercel (grátis)

1. Entre em https://vercel.com com a sua conta do GitHub (plano Hobby, gratuito).
2. Clique em **Add New… → Project** e escolha o repositório `promo-afiliado`.
3. Não mude nada: o Vercel reconhece o Next.js sozinho. Clique em **Deploy**.
4. Ao terminar, ele mostra o endereço (algo como `promo-afiliado.vercel.app`). Abra no celular.
5. A partir daí, cada `git push` na branch principal publica uma versão nova automaticamente.

Segredos (chaves de afiliado, tokens) nunca vão no código: ficam em
**Project → Settings → Environment Variables** no Vercel. A lista de variáveis fica em `.env.example`
a partir da etapa 2.

## Variáveis de ambiente (etapa 2)

Cadastre no Vercel em **Project → Settings → Environment Variables** (e faça **Redeploy** depois):

| Nome | O que é |
|---|---|
| `SHOPEE_APP_ID` | App ID do painel de afiliados da Shopee → Open API |
| `SHOPEE_SECRET` | Chave (secret) do mesmo painel |
| `AMAZON_ASSOCIATE_TAG` | Seu código de associado, como `seucodigo-20` |

No computador, copie `.env.example` para `.env.local` e preencha.
