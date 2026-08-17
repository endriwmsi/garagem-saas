# Garagem SaaS — SaaS de gestão para oficinas mecânicas

> ATENÇÃO: este arquivo ainda é o `CLAUDE.md` herdado do `abyo-platform` (clone-base). Descreve o domínio de negócio ANTIGO (revenda de recuperação de crédito) — stack, RBAC, padrões de UI e disciplina de verificação abaixo continuam válidos, mas as seções de domínio serão substituídas conforme `BRIEFING.md` e o plano de implementação forem executados. Ver `BRIEFING.md` na raiz para o domínio novo (oficinas mecânicas).

Documentação de contexto do projeto — para orientar trabalho em sessões futuras.

## O que é

Plataforma single-tenant (uma instalação por empresa contratante) de revenda de serviços de recuperação de crédito, com:
- Rede de indicação multinível (members indicam members, comissão sobe até 10 níveis)
- Catálogo de serviços configurável (form builder — campos dinâmicos por serviço)
- Envios de solicitações de serviço para clientes finais, com pagamento PIX
- Preenchimento e assinatura pública de documentos pelo cliente final
- Assinatura paga (renovação manual por ciclo, sem recorrência automática) para os members revendedores
- Área administrativa com RBAC granular (roles como linhas de banco, editáveis em runtime)

## Stack

- **TanStack Start** (Vite + Nitro) — full-stack React, server functions via `createServerFn`
- **TanStack Router** — file-based routing, `validateSearch` tipado (toda rota com search precisa de `search={}` explícito em `<Link>`)
- **Drizzle ORM** sobre **Neon Postgres** — `neon-http` para maioria das queries, `neon-serverless` (`core/db/transactional.ts`) só para transações interativas reais (comissão nível a nível, reserva de seat)
- **Cloudflare Workers** — hospedagem (`wrangler`, preset Cloudflare no Nitro, `nodejs_compat`)
- **Workers KV** — cache (roles/permissões, changelog)
- React Hook Form + Zod (não usa `@tanstack/react-form`)
- shadcn/ui, `@dnd-kit` (drag-and-drop de form builder), `xlsx` + `fflate` (importação/extração de planilhas), `aws4fetch` (S3), Resend (e-mail)
- Better Auth — só conta/sessão/e-mail-senha; RBAC é autoral (não usa o plugin `admin` de access-control)

## Gateways de pagamento (plugável)

Motivo da troca pra modelo plugável: um contratante foi banido da Woovi por problema da própria conta/CPF-CNPJ dele (nada relacionado à plataforma) e ficou sem conseguir receber — antes disso, a Woovi era hardcoded via env var, sem alternativa. Como a plataforma é single-tenant, cada instalação agora escolhe e configura o próprio gateway pela UI, com as próprias chaves.

- **Configuração por instalação, não por env var**: tabela `payment_gateway_config` (`src/core/db/schema/gateways.ts`) guarda, por `provider` (enum `payment_gateway_provider`: `"woovi" | "asaas"`), as credenciais cifradas (`credentialsCiphertext`, AES-256-GCM via `src/shared/lib/gateway-credentials.ts`, usa `crypto.subtle` — **não** `node:crypto`, que não roda de verdade no runtime do Worker mesmo com `nodejs_compat`, mesmo motivo documentado em `shared/lib/webpush.ts`), o `webhookSecret` (gerado por nós, o contratante cola no painel do gateway) e o resultado do último teste de conexão (`lastTestOk`/`lastTestedAt`). Chave de cifragem: env var `GATEWAY_CREDENTIALS_KEY` (32 bytes, base64, uma por instalação).
- **Exatamente um gateway ativo por vez** — reforçado por índice único parcial em `payment_gateway_config` (`WHERE active = true`), não só por convenção de código. Trocar de gateway é atômico (`domain/gateways/server/activate-gateway-config.ts`, via `dbTransactional.transaction`) e só é permitido depois de um teste de conexão OK (`test-gateway-connection.ts`) — nunca ativa uma credencial não validada.
- **Tela admin `/integracoes`** (`src/routes/(dashboard)/(admin)/integracoes/`) — catálogo de integrações em código (`src/domain/integracoes/lib/catalog.ts`, não banco), cards por categoria ("Pagamentos" hoje: Woovi e Asaas), cada um levando pra tela de detalhe (`$integrationId`) com o formulário de credenciais, teste de conexão e ativação daquele provider especificamente.
- **Abstração `PaymentGatewayClient`** (`src/domain/gateways/lib/types.ts`) — `findOrCreateCustomer`, `createCharge`, `testConnection`, `verifyWebhookSecret`, `parseWebhookPayload`. Duas implementações hoje: `woovi-client.ts` e `asaas-client.ts`. `create-pix-charge.ts`, `activate-subscription.ts` e o webhook único só conhecem essa interface, nunca o provider concreto — resolvida em runtime via `domain/gateways/lib/get-active-gateway-client.ts` (lê a config `active = true`, decifra, instancia o client certo; lança erro claro se nenhuma estiver ativa — cobre a janela de transição entre desativar um provider e ativar outro).
- **Sem tabela de mapeamento de cliente por gateway** — cada client resolve o cliente do provider por lookup a cada cobrança (Woovi: `GET /customer/{taxId}`, determinístico, correlationID = documento; Asaas: `GET /customers?cpfCnpj=`, já que o Asaas gera um id próprio não-determinístico), decisão deliberada pra não ter id de um provider sobrevivendo (e ficando stale) depois de uma troca de gateway.
- **Woovi/OpenPix** — `domain/gateways/lib/woovi-client.ts`. Host por ambiente salvo na config (`sandbox` → `api.woovi-sandbox.com`, `production` → `api.woovi.com`), header `Authorization` cru (sem "Bearer"). `correlationID` da cobrança = nosso `pixCharge.id`.
- **Asaas** — `domain/gateways/lib/asaas-client.ts`. Host por ambiente (`api-sandbox.asaas.com` / `api.asaas.com`), header `access_token` (sem "Bearer"). Asaas gera id próprio de cobrança (`pay_...`) — usamos `externalReference = pixCharge.id` pra casar de volta. QR/copia-cola é endpoint separado (`GET /payments/{id}/pixQrCode`), não vem já na criação da cobrança.
- **Webhook único** em `src/routes/api/webhooks/payments/index.ts` (`/api/webhooks/payments`) confirma pagamento de cobrança PIX, tanto de envio/solicitação quanto de assinatura, qualquer que seja o gateway ativo — resolve o gateway ativo, delega verificação (Woovi: header `X-Webhook-Secret`; Asaas: header `asaas-access-token`) e parsing do payload ao client. Payload Asaas só traz `payment.id` no corpo — `parseWebhookPayload` do Asaas faz um `GET /payments/{id}` extra pra achar o `externalReference` (por isso a interface é assíncrona). Requests sem `charge`/evento de confirmação (ex.: ping de teste ao cadastrar o webhook no painel) são ignoradas com 200.
- **Assinatura sem recorrência automática**: testamos o Pix Automático (`PIX_RECURRING`) da Woovi e a API não permite adiar a primeira cobrança pro início do próximo ciclo — `dayGenerateCharge` é só dia-do-mês (sem mês/ano), sempre resolve pra uma cobrança "logo" (mínimo 3 dias à frente), nunca um ciclo inteiro depois; descartado, e nenhum provider suportado hoje resolve isso de forma diferente. Modelo adotado: cobrança PIX avulsa manual por ciclo (`activate-subscription.ts` — mesmo mecanismo dos envios), acesso liberado pelo período do plano (`plan.cycle`), member paga o valor cheio de novo no vencimento (mesmo fluxo de "assinar", sem cron gerando cobrança).
- **Instalações já em produção** (pré-existentes a essa mudança): a Woovi deixou de vir de env var — é preciso abrir `/integracoes`, configurar (ou reconfigurar) a Woovi com as mesmas chaves que estavam no `.env`, testar e ativar; não há migração automática das env vars antigas pro banco.
- **Estorno** — `parseWebhookPayload` devolve `kind: "confirmed" | "refunded" | "refund_partial"` (não mais um booleano `confirmed`). Estorno TOTAL (`handlePixChargeRefund`, webhook route) marca `pixCharge`/`serviceRequest.paymentStatus` como `"refunded"`, cancela assinatura vinculada (mesmo mecanismo de `cancel-subscription.ts`) e reverte via `domain/comissoes/server/reverse-commission.ts` a comissão de rede ainda não sacada (`commission.status` `pending`/`available` → debita `user_balance`, marca `cancelled`); comissão já `paid` (saque já processado, `mark-commissions-paid-fifo.ts`) não é revertida automaticamente — fica registrada em `audit_log` pra decisão manual do financeiro, dinheiro já saiu de verdade. Estorno PARCIAL nunca reverte nada automaticamente (não dá pra saber que fração da comissão corresponde ao valor devolvido) — só loga pra revisão manual. Evento da Woovi usado (`OPENPIX:TRANSACTION_REFUND_RECEIVED`) tem documentação contraditória (uma página da Woovi marca como deprecated, outra ainda lista como assinável) — é o único com payload documentado que expõe `charge.correlationID` direto; revalidar contra a doc se um estorno real não reverter a comissão.

## Domínios de negócio (nomenclatura atual)

Atenção: houve renomeações (`envios`→`solicitacoes`, `servicos`→`gerenciar-servicos`) feitas fora de sessões documentadas aqui — sempre confirmar nome de rota atual antes de assumir, várias referências antigas (`/envios/$envioId`, `/servicos/$serviceId`) já foram encontradas e corrigidas via `tsc --noEmit`.

- `src/domain/solicitacoes/` — CRUD de solicitações de serviço (member side) + pagamento PIX bulk
- `src/routes/(dashboard)/solicitacoes/` — member vê/paga suas solicitações
- `src/routes/(dashboard)/(admin)/gerenciar-solicitacoes/` — seat gerencia todas solicitações (status pagamento, notificar, excluir)
- `src/domain/acoes/` + `src/routes/(dashboard)/(admin)/acoes/` — campanhas (ações), status de baixa por órgão (SPC, Boa Vista, Serasa, Cenprot Nacional, Cenprot SP); tela de detalhe `$acaoId` lista clientes da ação via `service_request` vinculado, com extração xlsx+zip
- `src/domain/fichas/` — lógica de extração de clientes (xlsx + zip com documentos), usada tanto em `/clientes` (admin, todos clientes) quanto em `/acoes/$acaoId` (clientes de uma ação específica)
- `src/routes/(dashboard)/(admin)/clientes/` — gestão de clientes/fichas (não mexer sem necessidade explícita — comportamento de extração é referência para outras telas)

## Modelo de pagamento PIX (pix_charge)

Um `pix_charge` pode cobrir 1..N `service_request` (pagamento em lote). Tabela em `src/core/db/schema/envios.ts`:
```ts
pixCharge: { id, userId, totalAmountInCents, brCode, status (pending/confirmed/expired), createdAt, confirmedAt }
```
`serviceRequest.pixChargeId` referencia essa tabela (substituiu antigos `asaasPaymentId`/`asaasCustomerId`, removidos).

Fluxo: usuário seleciona N solicitações não pagas → `createEnvioPixCharge` soma total, cria 1 `pixCharge`, chama Woovi, linka todas as `serviceRequest` → modal exibe QR+copia-cola, faz polling (`usePixChargeStatus`, 3s) → webhook Woovi confirma → marca `pixCharge` e todas `serviceRequest` vinculadas como pagas → dispara `processCommission` por request.

## RBAC

`src/core/auth/permissions.ts` define `statements` (recurso → ações possíveis). Roles guardadas em `role.permissions` (jsonb), cache em Workers KV, fallback DB. `requirePermission("recurso:acao")` em toda server function sensível. Seed de roles padrão em `src/core/db/seed.ts` (Owner, Técnico, Admin, Operador, Financeiro, Visualizador) via helpers `allPermissions()`/`allExcept()`/`readOnlyPermissions()`.

Recurso `envios` atual: `["read", "process", "export", "delete", "notify"]`.

**Recurso novo em `statements` não propaga sozinho pras roles já existentes no banco.** `allPermissions()`/`allExcept()`/`readOnlyPermissions()` só rodam de fato em `seedDefaultRoles()`, chamado uma única vez pelo wizard `/setup` — uma instalação já rodando fica com o `role.permissions` congelado no snapshot de quando foi seedada, e `updateRole` bloqueia edição de roles `isSystem: true` via UI. Depois de mudar `statements`, sempre rodar `scripts/sync-role-permissions.ts` (idempotente, só aditivo, nunca remove nada) contra cada ambiente, e depois invalidar o cache KV de toda role que ele reportou como alterada (o próprio script imprime os comandos `wrangler kv key delete` prontos no final).

**Três ambientes KV distintos, fácil confundir** — `DATABASE_URL` de banco e binding `CACHE_KV` de cache não andam necessariamente juntos:

| ambiente | namespace-id | comando |
| --- | --- | --- |
| produção remota | `wrangler.jsonc` (sem `-c`) | `wrangler kv key delete --binding CACHE_KV --remote "role:<id>"` |
| preview remota | `wrangler.preview.jsonc` | acrescentar `-c wrangler.preview.jsonc` |
| dev local (`pnpm dev` = `vite dev`, sem `--mode preview`) | Miniflare local (`.wrangler/state/v3/kv/`), mas com o namespace-id de **produção** — `vite.config.ts` só troca pra `wrangler.preview.jsonc` quando `mode === "preview"` | tirar `--remote` |

`.env.local` tem duas linhas `DATABASE_URL` (produção comentada, preview ativa) — scripts `tsx` sempre batem no banco que estiver descomentado ali, independente de qual KV o dev server local está usando.

## Padrões de UI estabelecidos (reusar, não reinventar)

- **Tabelas com estado na URL**: `validateSearch` (Zod) + `Route.useSearch()` + `navigate({ search: (prev) => ({...prev, campo}) })`
- **`DataTable`** (`src/shared/components/ui/data-table.tsx`) — props `getRowId`, `rowSelection`/`onRowSelectionChange`, `enableRowSelection?: (row) => boolean`, `pagination`
- **`PageContainer`/`PageHeader`** — layout padrão de toda página
- **AlertDialog fora do DropdownMenu** — para ações destrutivas em linha de tabela: dialogs como irmãos fora da árvore do `DropdownMenu` (não dentro), controlados por estado `confirming`, evita desmontar ao fechar dropdown
- **Extração xlsx+zip** — `buildAndDownloadExtraction` (`src/domain/fichas/lib/build-extraction.ts`, SheetJS + fflate), sempre escopada a 1 `serviceId` por chamada; ao extrair de tela sem filtro de serviço, agrupar seleção por `serviceId` resolvido e chamar 1x por grupo
- **Seleção de tabela cross-page**: `rowSelection` do TanStack Table sobrevive à paginação, mas `data` da página atual não — se precisar resolver algo por id fora da página atual (ex: `serviceId` de uma ficha), acumular num state `Record<id, valor>` via `useEffect` a cada mudança de `data`, nunca usar só o array da página atual

## Migrations — cuidado com drizzle-kit

Adicionar coluna nova E remover coluna antiga na mesma tabela, no mesmo diff, dispara prompt interativo do drizzle-kit ("é rename?") que quebra em ambiente não-TTY (`Interactive prompts require a TTY terminal`). Solução: separar em duas migrations/dois ciclos `pnpm db:generate` + `pnpm db:migrate` — primeiro só adiciona, depois só remove.

## Disciplina de verificação (sempre, antes de considerar tarefa pronta)

1. `pnpm exec tsc --noEmit`
2. `pnpm exec biome check --write <arquivos tocados>`
3. `pnpm build` (também regenera route tree do TanStack Router)
4. Para lógica de servidor nova que mexe em dinheiro/dados sensíveis: script descartável `tsx --env-file=.env.local scripts/tmp-*.ts` batendo no Neon real, sempre limpando tudo depois (deletar linhas criadas, confirmar zero sobra, apagar o script)

## Plano de implementação por fases

Ver `.claude/plans/na-raiz-desse-projeto-fancy-petal.md` para roteiro completo (Fase 0 a 10: fundação → RBAC/licença → catálogo → envios → rede/comissões → campanhas/preenchimento público → assinatura → crons → satélites). Cada fase tem critério de "pronto" próprio.

## Modo de resposta do usuário

Usuário pode ativar "caveman mode" (`/caveman:caveman`) — respostas terse, sem artigos/filler, fragmentos ok, termos técnicos exatos, código/commits/segurança sempre normais. Persiste até "stop caveman"/"normal mode".
