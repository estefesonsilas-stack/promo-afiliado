# Leitor de grupos do WhatsApp

Programa que roda no **seu computador** (precisa ficar ligado e conectado).

1. Instale o Node.js 20 ou mais novo.
2. Nesta pasta: `npm install`
3. Copie `.env.example` para `.env` e preencha (endereço do site, segredo e nomes dos grupos).
4. `npm start` e escaneie o QR code com o WhatsApp do **chip separado**
   (WhatsApp > Aparelhos conectados > Conectar um aparelho).

O login fica salvo na pasta `auth/`; nas próximas vezes não pede o QR de novo.

⚠️ Usa uma biblioteca não oficial, o que vai contra as regras do WhatsApp. Use um chip separado.
