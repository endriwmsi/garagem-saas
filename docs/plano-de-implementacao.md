# Plano de Implementação — Plataforma de Revenda de Serviços de Recuperação de Crédito

## Contexto

`ESPECIFICACAO-PROJETO.md` descreve do zero uma plataforma single-tenant (uma instalação por empresa contratante) de revenda de serviços de recuperação de crédito com rede de indicação multinível, comissionamento, catálogo configurável (form builder), envios de serviço com pagamento PIX, preenchimento/assinatura pública por cliente final, assinatura paga dos members, e uma área administrativa com RBAC granular. O objetivo agora é sair do zero de código de domínio e implementar tudo na ordem certa de dependência.

Levantamento do estado real do projeto (não é greenfield puro — é boilerplate do `create-tanstack-app`): TanStack Start + Vite + Nitro rodando, mas **sem nenhuma linha de código de domínio**. `src/db/schema.ts` só tem a tabela de exemplo `todos`; Better Auth está configurado sem adapter de banco (stateless) e sem os campos/roles do domínio; há duas conexões de banco redundantes (`src/db.ts` solto e `src/db/index.ts` via `pg`); não existem `src/domain/` nem `src/core/`; não há `wrangler.jsonc`; faltam a maioria dos componentes shadcn/ui, `react-hook-form`, `aws4fetch` e `resend`; não há migrations geradas.

Três decisões estruturais já foram tomadas com o usuário e não estão em aberto:
1. **Hospedagem migra para Cloudflare Workers** (driver `neon-http` + `neon-serverless` para transações, Workers KV para cache, `nodejs_compat`), conforme a especificação pede — não manter Node genérico.
2. **Trocar `@tanstack/react-form` por React Hook Form + Zod** em todo o projeto, conforme a especificação.
3. **Limpar os artefatos do scaffold** (`todos`, `src/db.ts`, `db/init.sql`, componente de exemplo do Better Auth) já na fase de fundação, não depois.

O roteiro da seção 10 da especificação (Fundação → Infra de dados → Licença/RBAC → Catálogo → Envios → Rede → Campanhas/preenchimento público → Assinatura → Crons → Satélites) é o esqueleto; abaixo cada fase é detalhada em passos concretos, com uma Fase 0 adicional para as duas mudanças transversais de stack.

### Decisões técnicas transversais

**RBAC não usa o access-control do plugin `admin` do Better Auth.** Esse plugin resolve permissões com roles estáticas definidas em código no boot; a especificação (5.2) pede roles como linhas de banco (`role.permissions` jsonb), editáveis por um seat em runtime, referenciadas por `user.roleId`. Usar Better Auth só para conta/sessão/e-mail-senha, estendido via `user.additionalFields`; todo o enforcement de permissão é autoral em `core/auth/permissions.ts` (`requirePermission("recurso:acao")`, lê role via cache KV com fallback DB). O `statements` da seção 5.2 vira o shape TypeScript da coluna jsonb, não uma API do Better Auth.

**Dois drivers Neon convivem desde a Fase 1**: `drizzle-orm/neon-http` (`src/core/db/index.ts`) para a quase totalidade das queries; `drizzle-orm/neon-serverless` (`src/core/db/transactional.ts`) só para os poucos fluxos que precisam de `db.transaction()` interativa real (promoção de comissão nível a nível na Fase 6, reserva atômica de seat).

**Duas tabelas "adiantadas" por causa de FK**: `acao` é criada no schema já na Fase 5 (Envios), pois `service_request.acaoId` referencia ela, mas sua UI de gestão só chega na Fase 7 (Campanhas). `coupon`/`coupon_usage` (agrupadas no roteiro dentro de "Rede") precisam existir e validar já na Fase 5, porque desconto de cupom é aplicado na criação do envio — o CRUD administrativo completo de cupom fica para a Fase 6, como o roteiro pede.

**Migrations por fase**, não uma migration gigante inicial: cada fase gera e commita sua fatia de schema (`pnpm db:generate`) antes de qualquer server function daquele domínio — nunca `db push` em produção.

---

## Fase 0 — Migração de hospedagem (Cloudflare Workers) e troca de formulários

Mudanças transversais que precisam estar prontas antes da Fundação, para ela já nascer na stack final.

**Cloudflare Workers**:
- Adicionar `wrangler` como devDependency; configurar o preset Cloudflare no `vite.config.ts` (`nitro({ preset: 'cloudflare_module', ... })` — confirmar nome exato do preset no `nitro-nightly` instalado, é um fork em movimento rápido).
- Criar `wrangler.jsonc` (name, `main` apontando para o output do Nitro, `compatibility_flags: ["nodejs_compat"]`, binding `assets`, `kv_namespaces` com placeholder de id preenchido na Fase 2).
- Segredos (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `LICENSE_KEY`, `ASAAS_API_KEY`, `S3_*`, `RESEND_*`) só via `wrangler secret put`, nunca em texto plano no `wrangler.jsonc`.
- Scripts novos: `deploy` (`wrangler deploy`), `cf-typegen` (`wrangler types`, gera tipos do binding `env`).
- Validar que Better Auth e `drizzle-orm/neon-http` rodam sob `workerd` (`wrangler dev`) sem erro de API Node ausente.

**React Hook Form**: remover `@tanstack/react-form`; adicionar `react-hook-form` + `@hookform/resolvers`; gerar o componente shadcn `form` (único que depende de RHF). Sem uso prévio de TanStack Form no código além do placeholder, então a troca é limpa.

**Arquivos-chave**: `wrangler.jsonc`, `vite.config.ts`, `package.json`, `src/components/ui/form.tsx`
**Pronto quando**: `pnpm build` gera output compatível com o preset Cloudflare; `wrangler dev` sobe sem erro de binding/compat; `form.tsx` existe.

---

## Fase 1 — Fundação

**Limpeza do scaffold**: remover `src/db.ts`, a tabela `todos` de `src/db/schema.ts` (schema migra para `src/core/db/schema/`), `db/init.sql`, `src/integrations/better-auth/header-user.tsx`; decidir se `vite-plugin-neon-new` continua fazendo sentido para dev local (ele provisiona branch Neon efêmera) ou se `.env.local` passa a apontar direto para um projeto Neon fixo; reescrever `.env.example` com as envs reais da seção 8.

**Estrutura de pastas**: `src/core/{db,auth,license,cache,providers}/`, `src/domain/`, `src/shared/{components,lib,hooks}/`.

**Schema base** (`src/core/db/schema/`):
- `auth.ts`: `user` (todos os campos de 5.1 via `additionalFields` do Better Auth — cpf/cnpj únicos, `accountType`, `roleId`, `isOwner`, `approved`, `banned`+`banReason`+`banExpires`, `referralCode`, `referredBy`, `commissionsSuspended`, `pixKey`, `lastLoginAt`, `lastSeenChangelogAt`), `session`, `account`, `verification`.
- `rbac.ts`: `role` (com `permissions` jsonb, `isSystem`), `seat_invitation`, `license_state`, `audit_log`, `instance_settings`.
- `drizzle.config.ts` aponta para `./src/core/db/schema/index.ts`; `pnpm db:generate` → primeira migration real, commitada.

**Conexão** (`src/core/db/`): `index.ts` (client `neon-http` único, substitui o antigo `src/db/index.ts`), `transactional.ts` (client `neon-serverless`, usado só a partir da Fase 6).

**Better Auth** (`src/core/auth/`): `config.ts` (`drizzleAdapter`, `emailAndPassword` com `sendResetPassword` via Resend, `session.cookieCache` com `maxAge` curto conforme 9.2), `permissions.ts` (`statements`, `hasPermission`, `requirePermission` middleware), `middleware.ts` (`authMiddleware`). `src/routes/api/auth/$.ts` passa a importar de `core/auth/config.ts`.

**E-mail** (`src/shared/lib/resend.ts`): client mínimo, usado já pelo reset de senha.

**Wizard de setup** (`src/domain/setup/`): rota `/setup` (só com banco vazio — checa se existe algum `user.isOwner = true`), cria o Owner + `instance_settings`, decodifica `LICENSE_KEY` (stub, enforcement completo só na Fase 3). Seed de roles padrão (Owner, Admin, Operador, Financeiro, Visualizador) em `src/core/db/seed.ts`, batendo com a tabela de permissões da seção 5.2, `isSystem = true`.

**Rotas base**: `(auth)/route.tsx` + `login`/`register`/`forgot-password` (já em RHF + shadcn `form`), `(dashboard)/route.tsx` (`beforeLoad` valida sessão), `(public)/sem-acesso/index.tsx` (lê `motivo` do search param). Gerar shadcn `card`, `dialog`, `dropdown-menu`, `sheet`, `avatar`, `badge`, `separator`, `sonner`, `sidebar`.

**Arquivos-chave**: `src/core/db/schema/{auth,rbac}.ts`, `src/core/auth/config.ts`, `src/core/auth/permissions.ts`, `src/domain/setup/server/create-owner.ts`

**Pronto quando**: `pnpm db:generate && pnpm db:migrate` roda limpo contra Neon vazio; `/setup` cria Owner + 5 roles seedadas; login do Owner funciona com sessão via cookie cache; nenhuma referência a `todos`/`src/db.ts` sobra no repo.

---

## Fase 2 — Infraestrutura de dados e cache (Workers KV)

Precisa existir antes do gate de permissões (Fase 3) e de assinatura (Fase 8) para não bater no Neon a cada requisição.

- `wrangler kv namespace create CACHE_KV` (+ `--preview`), preencher id no `wrangler.jsonc`.
- `src/core/cache/index.ts` (wrapper tipado sobre `env.CACHE_KV`) e `keys.ts` (`role:{roleId}`, `changelog:latest`).
- Padrão write-through: quem grava `role.permissions` também grava no KV na mesma operação (implementado de fato na Fase 3).
- Confirmar como o binding `env` chega até uma `createServerFn` no preset Cloudflare do Nitro escolhido — ponto de risco técnico, pode exigir adaptador.

**Arquivos-chave**: `src/core/cache/index.ts`, `wrangler.jsonc`
**Pronto quando**: uma escrita de teste no KV é lida de um isolate diferente (`wrangler dev --remote` ou deploy real) — prova que não é um `Map` em memória por isolate.

---

## Fase 3 — Licença e RBAC

- `src/core/license/index.ts`: decodifica/valida `LICENSE_KEY` (JWT/JWS) no boot, expõe `maxSeats`/`maxUsers`/`hasFeature()`/`expiresAt`; `license_state` passa a ser escrita de verdade (período de graça de 15 dias).
- `src/domain/seats/`: convite (`invite-seat.ts`, e-mail via Resend), aceite, revogação; enforcement `seats ativos + convites pendentes >= maxSeats` → `SEAT_LIMIT_REACHED`.
- `src/domain/roles/`: CRUD de `role` (exceto `isSystem`), grava no KV ao salvar `permissions`.
- `requireSeatCapacity()`/`requireUserCapacity()` (reaproveitado para members na Fase 6).
- `src/core/auth/audit.ts` (`logAudit()`), plugado nas server functions sensíveis a partir daqui.
- `(dashboard)/(admin)/route.tsx` com `beforeLoad` exigindo `accountType === 'seat'`. shadcn: `table`, `alert-dialog`, `tooltip`.

**Arquivos-chave**: `src/core/license/index.ts`, `src/domain/seats/server/invite-seat.ts`, `src/domain/roles/server/update-role.ts`
**Pronto quando**: convidar acima de `maxSeats` retorna `SEAT_LIMIT_REACHED`; editar permissão de role reflete numa nova requisição sem deploy; rota `(admin)` bloqueia não-seat com `motivo=permissao`.

---

## Fase 4 — Catálogo

- Schema (`catalog.ts`): `associacao`, `services`, `form_field`.
- `src/domain/associacoes/` (CRUD simples) e `src/domain/servicos/` (CRUD de `services` + `form_field` aninhado, toggles `publicLinkEnabled`/`requiresSignature`/`allowsSuccessPayment`).
- Drag-and-drop (`@dnd-kit/core` + `/sortable`) para `services.order` e `form_field.order`, `PATCH` em lote ao fim do drag.
- Grid de 2 colunas respeitando `width` (`full`/`half`) num componente compartilhado `src/shared/components/form-builder-preview.tsx` (reaproveitado na Fase 7).
- `user_service_price`: schema entra aqui (é sobre catálogo), tela de preço por member fica para a Fase 6.
- `src/shared/lib/s3.ts` (`aws4fetch`): primeiro uso real é `services.coverImageUrl`, URL pré-assinada, upload direto do client.

**Arquivos-chave**: `src/core/db/schema/catalog.ts`, `src/domain/servicos/server/reorder-services.ts`, `src/shared/lib/s3.ts`
**Pronto quando**: criar serviço com 4 campos variados, reordenar por drag-and-drop e persistir após reload; upload de capa não passa payload pelo Worker.

---

## Fase 5 — Envios

Depende 100% do Catálogo.

- Schema (`envios.ts`): `service_request`, `service_request_customer`, `service_request_field_value`, `service_request_document`; junto, por FK: `acao` (stub, sem UI ainda) e `coupon`/`coupon_usage`. Recomendação: adiantar também o schema de `public_submission` (nasce no mesmo momento que `service_request_customer`) para evitar estado "meio-criado" de cliente sem link — a *tela* pública fica para a Fase 7.
- `src/domain/envios/`: criação manual (RHF) e importação de planilha (`xlsx`) — linha vira `service_request_customer`, colunas que batem com `form_field.name` viram `service_request_field_value`.
- `src/domain/cupons/server/validate-coupon.ts`: validação de uso na criação do envio (CRUD administrativo completo fica para a Fase 6).
- `src/shared/lib/asaas.ts` (client REST via `fetch`), cobrança PIX avulsa, `src/routes/api/webhooks/asaas.ts` (marca `paid`/`paidAt`; disparo de comissão implementado de fato na Fase 6).
- Consulta pública (`(public)/consulta-publica`, `WHERE documento = $1` em `service_request_customer`) — implementar aqui (schema já existe), ligar no menu público só na Fase 10.
- Processamento pela equipe: mudar `service_request_customer.status`, anexar documentos.

**Arquivos-chave**: `src/core/db/schema/envios.ts`, `src/domain/envios/server/create-envio.ts`, `src/domain/envios/server/import-planilha.ts`, `src/routes/api/webhooks/asaas.ts`
**Pronto quando**: envio para 3 clientes via planilha, cobrança PIX sandbox, webhook marca `paid=true`; consulta pública não expõe `userId`/responsável.

---

## Fase 6 — Rede (indicação, comissões, saldos, saques, cupons)

Depende de Envios pagos disparando comissão.

- Schema (`rede.ts`): `commission`, `user_balance`, `withdrawal`.
- Cadastro público de member (campos de negócio em `register`: `referredBy` via código, `accountType='member'`, `approved=false`); enforcement de `maxUsers` no hook `before` do `sign-up`.
- Aprovação de member (`src/domain/members/server/approve-member.ts`), segundo ponto de enforcement.
- `src/domain/comissoes/server/process-commission.ts`: processamento nível a nível (até 10, pula Owner/seats/`commissionsSuspended`) usando `core/db/transactional.ts` (`neon-serverless`) por ser transação interativa multi-passo.
- Cupom: CRUD administrativo completo.
- `src/domain/saques/`: `withdrawal` limitado a `availableBalanceInCents`, aprovação por seat.
- `user_service_price`: tela de preço de revenda por member × serviço.
- `notification` (schema + registro de eventos) entra aqui — UI do sino fica para a Fase 10.

**Arquivos-chave**: `src/core/db/schema/rede.ts`, `src/domain/comissoes/server/process-commission.ts`, `src/domain/saques/server/request-withdrawal.ts`
**Pronto quando**: pagar envio de member indicado gera `commission pending` em cadeia até 10 níveis, respeitando exclusões; saque acima do saldo disponível é rejeitado.

---

## Fase 7 — Campanhas e preenchimento público

- UI completa de `acao` (schema já existe): status por órgão (SPC, Boa Vista, Serasa, Cenprot Nacional, Cenprot SP), `visivel`/`permiteEnvios`.
- `(public)/preenchimento/$token`: formulário público reaproveitando `form-builder-preview`, grava em `service_request_customer`/`service_request_field_value`.
- Assinatura digital: canvas → PNG no S3 (`signatureUrl`), PDF final via **jsPDF** (dados + assinatura + `retroactiveDate` aleatória até 60 dias), salvo em `signedDocumentUrl`.
- Upload de documentos pelo cliente final (`origin=end_client`), token do `public_submission` como autenticação.
- Estrutura de chaves S3: `envios/{serviceRequestId}/{customerId}/...`, `submissions/{submissionId}/assinatura.png|documento-assinado.pdf`.

**Arquivos-chave**: `src/domain/preenchimento-publico/server/submit-signature.ts`, `src/domain/preenchimento-publico/server/generate-signed-pdf.ts`
**Pronto quando**: cliente final preenche, assina, e o sistema produz PDF com dados+assinatura+data retroativa; `public_submission.status` avança corretamente.

---

## Fase 8 — Assinatura dos members

- Schema (`planos.ts`): `plan`, `subscription`, `subscription_notice`.
- `src/domain/planos/` (CRUD, `warningDays` por plano) e `src/domain/assinaturas/` (criação em trial no cadastro, cobrança recorrente Asaas, webhook).
- `requireActiveSubscription()` no `beforeLoad` da área de members + server function; falha → `motivo=assinatura`.

**Arquivos-chave**: `src/core/db/schema/planos.ts`, `src/domain/assinaturas/server/require-active-subscription.ts`
**Pronto quando**: `subscription.status=expired` bloqueia com `motivo=assinatura`; trial dentro do prazo acessa normalmente.

---

## Fase 9 — Rotinas automáticas (crons)

- Cron Triggers no `wrangler.jsonc`; confirmar como o preset Cloudflare do Nitro expõe `scheduled()` (risco técnico — pode exigir endpoint HTTP + Cron Trigger em vez de handler nativo).
- `promote-commissions`: `pending`→`available` por `availableAt`, migra saldo (via `neon-serverless`).
- `check-subscription-expiration`: avisos por `plan.warningDays` sem `subscription_notice` duplicado; vencidas sem confirmação → `expired`.
- `check-user-inactivity`: schema `inactivity_notice`; marcos 30/45/60/75/90 dias; aos 90, suspende comissões, cancela `pending` em carência, reverte `referredBy=null` da rede; login reseta o ciclo.
- Todos auditam via `logAudit()` como ação do sistema.

**Arquivos-chave**: `src/core/db/schema/inatividade.ts`, `src/domain/crons/{promote-commissions,check-subscription-expiration,check-user-inactivity}.ts`
**Pronto quando**: rodar cada cron manualmente contra dados semeados com datas retroativas produz exatamente os efeitos esperados, sem duplicar aviso ao rodar duas vezes no mesmo dia.

---

## Fase 10 — Satélites

- Schema (`conteudo.ts`): `announcement`, `changelog`, `feedback`.
- `src/domain/changelog/`: publicar grava `publishedAt` no KV (write-through); `beforeLoad` do layout autenticado compara com `user.lastSeenChangelogAt` (zero query extra); marcar como visto atualiza o campo.
- `src/domain/dashboard/`: métricas diferenciadas por `accountType`.
- `src/domain/notificacoes/`: painel/sino consumindo `notification` (alimentada desde a Fase 6).
- `src/domain/feedback/`: formulário público + autenticado.
- Ligar `consulta-publica` (Fase 5) no menu público.

**Arquivos-chave**: `src/core/db/schema/conteudo.ts`, `src/domain/changelog/server/publish-changelog.ts`, `src/domain/dashboard/server/get-metrics.ts`
**Pronto quando**: publicar changelog atualiza KV imediatamente; indicador de novidade aparece sem query extra; dashboards de seat e member mostram métricas distintas.

---

## Verificação end-to-end

Cada fase tem seu próprio critério de "pronto" acima (testável rodando `pnpm dev`/`wrangler dev` e navegando o fluxo). Ao final de todas as fases, o teste de ponta a ponta é: rodar `/setup` num banco vazio → convidar um seat → cadastrar um member indicado por outro → criar um serviço com form builder → o member solicitar o serviço para clientes via planilha → pagar via PIX sandbox do Asaas → comissão subir a cadeia → cliente final preencher/assinar pelo link público → saque ser solicitado e aprovado → crons diários rodarem sem duplicar efeitos. Isso exercita a cadeia completa de dependências desenhada nas Fases 1–9.
