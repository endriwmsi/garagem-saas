# Garagem SaaS

Clonado a partir do `abyo-platform` (mesma stack/arquitetura, domínio de negócio diferente — ver `BRIEFING.md`). Ver `CLAUDE.md` para contexto completo do domínio/stack. Este README cobre só o essencial pra rodar local e fazer deploy na Cloudflare.

## Requisitos

- Node + pnpm
- Conta Cloudflare com Workers + KV habilitados (`wrangler login` antes do primeiro deploy)
- Projeto Neon Postgres (uma instância por ambiente)

## Desenvolvimento local

```bash
pnpm install
pnpm dev              # vite dev, lê .env.local
```

`.env.example` lista todas as variáveis necessárias — copiar pra `.env.local` e preencher antes de rodar.

## Banco de dados (Drizzle)

```bash
pnpm db:generate      # gera migration a partir do schema
pnpm db:migrate       # aplica migrations (nunca usar db:push em produção)
pnpm db:studio        # inspeciona o banco
```

## Antes do primeiro deploy — checklist

1. **KV namespace**: criar um namespace por ambiente e preencher o `id` no respectivo wrangler config. O binding **precisa se chamar `CACHE_KV`** (é o nome que `src/core/cache/index.ts` lê via `env.CACHE_KV`) — hoje `wrangler.jsonc` está com o binding `"KV"` e `wrangler.preview.jsonc` está com `"CACHE_KV_PREVIEW"`; corrigir os dois pra `"CACHE_KV"` antes de deployar, senão o cache de permissões/changelog quebra em runtime.
   ```bash
   wrangler kv namespace create CACHE_KV                 # produção
   wrangler kv namespace create CACHE_KV --preview        # preview do mesmo namespace, se aplicável
   ```
   Copiar o `id` retornado para `kv_namespaces` no `wrangler.jsonc` (produção) e no `wrangler.preview.jsonc` (preview).
2. **Tipos do binding `env`**: depois de qualquer mudança em `wrangler.jsonc`, regenerar os tipos:
   ```bash
   pnpm cf-typegen
   ```
3. **Migrations aplicadas** no Neon do ambiente antes do primeiro request (`pnpm db:migrate`, com `DATABASE_URL` do ambiente-alvo).

## Deploy

Cada ambiente é um Worker separado, com seu próprio config (`wrangler.jsonc` = produção, `wrangler.preview.jsonc` = preview) e seu próprio conjunto de secrets — não são compartilhados.

### Produção

```bash
pnpm deploy           # vite build && wrangler deploy
```

### Preview

```bash
pnpm deploy:preview   # pnpm build && wrangler deploy -c wrangler.preview.jsonc
```

## Secrets (produção e preview)

Segredos nunca vão em texto plano no `wrangler.jsonc`/`wrangler.preview.jsonc` — sempre via `wrangler secret put`. Rodar cada comando abaixo e colar o valor quando solicitado.

### Produção (usa `wrangler.jsonc`, não precisa de `-c`)

```bash
wrangler secret put DATABASE_URL
wrangler secret put BETTER_AUTH_SECRET
wrangler secret put LICENSE_KEY
wrangler secret put GATEWAY_CREDENTIALS_KEY
wrangler secret put S3_BUCKET
wrangler secret put S3_REGION
wrangler secret put S3_ACCESS_KEY_ID
wrangler secret put S3_SECRET_ACCESS_KEY
wrangler secret put RESEND_API_KEY
wrangler secret put RESEND_FROM_EMAIL
```

`BETTER_AUTH_URL` não é secret — configurar como `vars` no `wrangler.jsonc` (domínio da instalação em produção).

`GATEWAY_CREDENTIALS_KEY` é uma chave simétrica gerada por essa instalação (32 bytes, base64 — ex. `openssl rand -base64 32`), usada só pra cifrar as credenciais de gateway de pagamento salvas no banco. Gateway de pagamento (Woovi, Asaas, ...) não usa mais secret nenhum aqui — configura-se pela tela `/integracoes` depois do deploy (ver seção "Gateways de pagamento" no `CLAUDE.md`).

### Preview (aponta pro `wrangler.preview.jsonc` via `-c`)

```bash
wrangler secret put DATABASE_URL -c wrangler.preview.jsonc
wrangler secret put BETTER_AUTH_SECRET -c wrangler.preview.jsonc
wrangler secret put LICENSE_KEY -c wrangler.preview.jsonc
wrangler secret put GATEWAY_CREDENTIALS_KEY -c wrangler.preview.jsonc
wrangler secret put S3_BUCKET -c wrangler.preview.jsonc
wrangler secret put S3_REGION -c wrangler.preview.jsonc
wrangler secret put S3_ACCESS_KEY_ID -c wrangler.preview.jsonc
wrangler secret put S3_SECRET_ACCESS_KEY -c wrangler.preview.jsonc
wrangler secret put RESEND_API_KEY -c wrangler.preview.jsonc
wrangler secret put RESEND_FROM_EMAIL -c wrangler.preview.jsonc
```

### Outros comandos úteis

```bash
wrangler secret list                            # produção
wrangler secret list -c wrangler.preview.jsonc   # preview
wrangler secret delete NOME_DA_VAR [-c wrangler.preview.jsonc]
wrangler tail                                    # logs em tempo real, produção
wrangler tail -c wrangler.preview.jsonc          # logs em tempo real, preview
```
