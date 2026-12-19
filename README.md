# Promo Afiliado

App gratuito que transforma promoções em posts prontos para um grupo de WhatsApp de afiliado
(link de afiliado + texto + imagem no layout).

Stack: Next.js (App Router) + TypeScript + Tailwind, hospedado no Vercel. Sem serviços pagos.

## Andamento

- [x] Etapa 1 — Projeto base e publicação
- [x] Etapa 2 — Reconhecer a loja e gerar o link de afiliado
- [x] Etapa 3 — Dados do produto (nome, preço, foto), editáveis
- [x] Etapa 4 — Texto de Disparo (geral, por loja, modo avançado, sorteio de variações)
- [x] Etapa 5 — Imagem no layout (Template de Stories: Padrão, Expandido, Engajamento; foto própria)
- [x] Etapa 6 — Prévia, copiar texto, baixar imagem e compartilhar
- [x] Bot do Telegram (acesso por código, /pessoas, /remover)
- [x] Etapa 7 — Leitor de grupos do WhatsApp (pasta `leitor/`)
- [x] Etapa 8 — Fila de aprovação com intervalo entre envios
- [ ] Etapa 9 — Abrir para outras pessoas (login, IDs e grupos por usuário, banco)
- [ ] Extras (Relatórios, Produtos, Cupons, Meu Site, Link Bio, modo automático da Shopee, agendamento)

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

## Variáveis de ambiente

Cadastre no Vercel em **Project → Settings → Environment Variables** e faça **Redeploy** depois.
No computador, copie `.env.example` para `.env.local`.

| Nome | Obrigatória? | O que é |
|---|---|---|
| `SITE_PASSWORD` | **sim** | Senha para entrar no site. Sem ela, o site fica bloqueado. |
| `SHOPEE_APP_ID`, `SHOPEE_SECRET` | para Shopee | Painel de afiliados da Shopee → Open API |
| `AMAZON_ASSOCIATE_TAG` | para Amazon | Seu código de associado, como `seucodigo-20` |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | fila, bot, salvar modelos | Banco gratuito (veja abaixo) |
| `TELEGRAM_BOT_TOKEN` | para o bot | Token dado pelo BotFather |
| `TELEGRAM_WEBHOOK_SECRET` | para o bot | Texto secreto que você inventa (letras e números) |
| `TELEGRAM_OWNER_ID` | para o bot | Seu ID numérico do Telegram (fale com @userinfobot) |
| `ACCESS_CODE` | opcional | Código que você dá a quem pode usar o bot |
| `LEITOR_SECRET` | para o leitor | Texto secreto que você inventa; o mesmo vai em `leitor/.env` |
| `INTERVALO_ENVIO_MIN` | opcional | Minutos entre posts enviados ao grupo (padrão 4) |

## Upstash Redis (grátis)

1. Crie conta em https://upstash.com e, em **Redis → Create Database**, escolha o plano Free.
2. Na página do banco, aba **REST API**, copie `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN` para o Vercel.

## Bot do Telegram

1. No Telegram, converse com **@BotFather**, envie `/newbot` e siga os passos. Ele entrega o **token**.
2. Cadastre as variáveis do Telegram no Vercel e faça Redeploy.
3. Registre o webhook (troque os três valores; rode uma vez no computador):

```bash
curl "https://api.telegram.org/botSEU_TOKEN/setWebhook" \
  -d "url=https://SEU-APP.vercel.app/api/telegram" \
  -d "secret_token=SEU_TELEGRAM_WEBHOOK_SECRET"
```

4. Mande `/start` ao bot. Cole um link de afiliado (com cupom e preço se quiser: `link PROMO30 79,90`).
5. Para liberar outra pessoa, passe o `ACCESS_CODE` a ela. Você vê quem tem acesso com `/pessoas` e remove com `/remover ID`.

## Leitor de grupos (WhatsApp)

Veja `leitor/README.md`. Os posts chegam à aba **Fila** (e ao seu Telegram, com botões Aprovar/Descartar);
depois de aprovados, o leitor envia ao seu grupo respeitando o intervalo.
