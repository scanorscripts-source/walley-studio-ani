# Backend seguro do Walley Studio Ani

Este Worker faz a ponte entre o site estático do GitHub Pages e a API DeepSeek. A chave DeepSeek e o token de acesso ficam como **Secrets** no Cloudflare, nunca no código do navegador ou no Git.

## Configuração

1. Crie uma conta Cloudflare e abra **Workers & Pages**.
2. Crie um Worker chamado `walley-studio-ani-api` e publique este diretório com Wrangler (ou conecte o repositório usando a raiz `worker`).
3. Em **Settings → Variables and Secrets**, adicione como tipo **Secret**:
   - `DEEPSEEK_API_KEY`: sua chave criada no painel oficial DeepSeek.
   - `WALLEY_ACCESS_TOKEN`: um token aleatório longo, diferente da chave DeepSeek.
4. Em **Settings → Variables and Secrets**, confirme a variável não secreta `ALLOWED_ORIGINS` com:
   `https://scanorscripts-source.github.io,http://localhost:5173`
   Remova a origem localhost em produção se não precisar dela.
5. Faça Deploy e copie a URL `https://...workers.dev`.

## Publicar com Wrangler

Requer Node.js 20+ e Wrangler. A partir desta pasta:

```sh
npm install --save-dev wrangler
npx wrangler login
npx wrangler secret put DEEPSEEK_API_KEY
npx wrangler secret put WALLEY_ACCESS_TOKEN
npx wrangler deploy
```

Quando o comando solicitar, cole o valor do segredo no terminal. Nunca o coloque em `wrangler.toml`, no GitHub, em mensagens ou no código do site.

## Usar no Walley Studio Ani

No painel **Assistente de IA**, informe:
- URL do Worker (sem barra final).
- O mesmo `WALLEY_ACCESS_TOKEN` configurado no Cloudflare.

Esses dois valores ficam apenas na memória da página e desaparecem ao recarregar. A chave DeepSeek não é digitada nem transmitida pelo navegador.

## Rotas

- `GET /api/health`: confirma a configuração e autenticação, sem expor segredos.
- `POST /api/test`: faz uma chamada curta real ao DeepSeek.
- `POST /api/chat`: recebe mensagens e contexto opcional do roteiro atual.

O Worker valida origem, token, tamanho e formato das mensagens, usa o modelo `deepseek-flash`, desativa streaming nesta primeira versão e ativa a verificação de segurança do provedor.

## Segurança e custos

O token de acesso é uma barreira adicional, não substitui controle de uso. Mantenha-o privado, não o reutilize e regenere-o se houver suspeita de vazamento. A API DeepSeek pode cobrar por uso conforme sua conta e modelo; Cloudflare Workers também possui limites e condições do plano gratuito. Verifique os painéis dos provedores antes de usar em escala. Esta integração não cria nem ativa cobrança por conta própria.
