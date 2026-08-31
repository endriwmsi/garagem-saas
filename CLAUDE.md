# Garagem SaaS — SaaS de gestão para oficinas mecânicas

Documentação de contexto do projeto — para orientar trabalho em sessões futuras.

## O que é

Plataforma single-tenant (uma instalação por oficina contratante) de gestão de oficina mecânica, com:
- Ordem de Serviço (OS) como entidade central: cliente + veículo + diagnóstico + orçamento (itens de serviço + peças) + prazo
- Peças com margem de lucro (preço de venda sempre calculado a partir de custo+margem) e controle de estoque auditável (movimentações, nunca um contador solto)
- CRM em funil (estágios configuráveis, kanban) — OS se move entre estágios, cada mudança grava evento na timeline
- Automação de mensagem por WhatsApp: gatilho por mudança de estágio (aprovação de orçamento) e por data de nascimento do cliente (aniversário)
- WhatsApp plugável — Meta Cloud API (oficial) ou Evolution API (não-oficial), a oficina escolhe e configura pela UI
- Área administrativa com RBAC granular (roles como linhas de banco, editáveis em runtime)

**Cliente final nunca acessa a plataforma** — sem login, sem portal público. Todo contato é unidirecional via WhatsApp; aprovação/recusa de orçamento é tratada pelo atendente/mecânico dentro do sistema, não por um formulário público.

## Stack

- **TanStack Start** (Vite + Nitro) — full-stack React, server functions via `createServerFn`
- **TanStack Router** — file-based routing, `validateSearch` tipado (toda rota com search precisa de `search={}` explícito em `<Link>`)
- **Drizzle ORM** sobre **Neon Postgres** — `neon-http` para maioria das queries, `neon-serverless` (`core/db/transactional.ts`) só para transações interativas reais (criação de OS: item de serviço + item de peça + baixa de estoque + evento de timeline, tudo ou nada; troca de provider de WhatsApp ativo)
- **Cloudflare Workers** — hospedagem (`wrangler`, preset Cloudflare no Nitro, `nodejs_compat`)
- **Workers KV** — cache (roles/permissões, changelog)
- React Hook Form + Zod (não usa `@tanstack/react-form`)
- shadcn/ui, `@dnd-kit` (kanban do CRM), `xlsx` (exportação de listas), `aws4fetch` (S3), Resend (e-mail)
- Better Auth — conta/sessão, e-mail+senha ou username+senha (plugin `username`); RBAC é autoral (não usa o plugin `admin` de access-control)
- Sem geração de PDF via lib (`jspdf`/`pdf-lib` removidos) — impressão de OS usa `window.print()` nativo do navegador (ver seção "Ordens de Serviço")

## Domínios de negócio

- `src/domain/clientes/` + `src/routes/(dashboard)/(admin)/gerenciar-clientes/` — cadastro de cliente final (nome, e-mail, telefone/WhatsApp, documento, **data de nascimento** — usada pela automação de aniversário). Ficha do cliente lista os veículos dele.
- `src/domain/veiculos/` + `gerenciar-veiculos/` — veículo vinculado a 1 cliente (`clienteId` FK `onDelete: cascade`). Rota própria, não só sub-tela do cliente.
- `src/domain/pecas/` + `gerenciar-pecas/` — peça com `precoCustoCentavos` + margem (`margemTipo`: `percentual` — basis points, 2550 = 25,50% — ou `fixo` — centavos). **`precoVendaCentavos` é sempre recalculado no servidor** (`calcularPrecoVenda`, `domain/pecas/lib/preco-venda.ts`), nunca aceito do client. Estoque sem coluna de saldo: `movimentacao_estoque` (tipo `entrada`/`saida`) é a fonte de verdade, saldo é sempre `SUM` (`estoque-saldo.ts`).
- `src/domain/equipe/` + `src/domain/seats/` — **um funcionário é um `user` com `accountType: "seat"`**, criado via convite (`seats/server/accept-invitation.ts`), nunca autocadastro público. `funcionario` (`schema/equipe.ts`) é 1:1 com `user` via `userId`, guarda só `salarioFixoCentavos`/`valorHoraCentavos` (nullable) — criado automaticamente junto da conta (no aceite de convite e no wizard `/setup` pro Owner). `roleId` mora em `user`, não duplicado em `funcionario`. Tela `/gerenciar-equipe` mistura convite/listagem/desativação (`seats`) com edição de remuneração (`equipe`, dialog `RemuneracaoDialog`).
- `src/domain/servicos/` + `gerenciar-servicos/` — catálogo simples (nome, categoria em texto livre, preço base, tempo estimado em minutos). Sem form builder dinâmico, sem gate por plano/associação — eram específicos do domínio antigo.
- `src/domain/ordens-servico/` — núcleo do produto, ver seção própria abaixo.
- `src/domain/crm/` — `estagio_funil` (nome/ordem/cor), tela `/gerenciar-crm` com kanban (`KanbanBoard`, dnd-kit `useDraggable`/`useDroppable` cru) e config de estágios (`EstagiosManager`, reordena por botões ↑/↓, não drag). `deleteEstagio` recusa apagar estágio com OS nele.
- `src/domain/whatsapp/` + `src/domain/integracoes/` — ver seção "WhatsApp plugável" abaixo.
- `src/domain/automacoes/` — motor de gatilho (`tipo`: `estagio` | `aniversario`), ver seção própria abaixo.
- `src/domain/roles/`, `src/domain/setup/` — RBAC e wizard de primeira instalação, ver seção "RBAC" abaixo.
- `src/domain/dashboard/`, `src/domain/changelog/`, `src/domain/feedback/`, `src/domain/contato/` — infra genérica herdada, sem mudança de escopo.

## Ordens de Serviço

Entidade central (`schema/ordens-servico.ts`): `ordem_servico` + `ordem_servico_item_servico` + `ordem_servico_item_peca` + `ordem_servico_evento` (timeline).

- **Criação é transacional de ponta a ponta** (`create-ordem-servico.ts`, `dbTransactional.transaction`): insere a OS, os itens de serviço, os itens de peça, a baixa de estoque (`movimentacao_estoque` tipo `saida`) e o evento "criada" — tudo ou nada. Nasce no primeiro `estagio_funil` por `ordem` (não tem estágio fixo "inicial", é sempre o de menor `ordem`).
- **Preço de peça nunca vem do client** — `create-ordem-servico.ts` recebe só `pecaId`+`quantidade`, relê `peca.precoVendaCentavos` no servidor e trava esse valor no item da OS (`precoUnitarioCentavos`). Não recalcula se a margem da peça mudar depois.
- **Edição pós-criação é limitada de propósito**: só `diagnostico`/`descricaoAprovacao`/`mecanicoResponsavelId`/`prazoEstimado` são editáveis depois (`update-detalhes.ts`). Itens de serviço/peça ficam travados — mexer neles exigiria reconciliar a baixa de estoque já feita (estornar e rebaixar), não implementado. Orçamento adicional depois de criada é, hoje, um problema em aberto (provavelmente um fluxo de "aditivo" no futuro, não edição dos itens existentes).
- **Mudança de estágio** (`update-estagio.ts`) grava evento na timeline e dispara `dispatchEstagioAutomacao` (`domain/automacoes`) — nunca lança: falha de automação (sem provider WhatsApp ativo, sem telefone do cliente, erro de rede) vira evento `tipo: "automacao"` na timeline, não erro pra quem mudou o estágio.
- **Impressão/PDF**: rota `gerenciar-ordens-servico/$ordemServicoId/imprimir` sem chrome do dashboard (sidebar/header/dock escondidos via classe `print:hidden`, aplicada em `(dashboard)/route.tsx`), dispara `window.print()` sozinha ao carregar — "Salvar como PDF" fica a cargo do navegador. Decisão deliberada pra não reintroduzir lib de PDF nem lidar com runtime Node no Worker.
- `mecanicoResponsavelId` referencia `funcionario.id` (não `user.id` direto), sem `onDelete` — permitido `null`, revisar quando existir fluxo de desligar funcionário.

## WhatsApp plugável

Mesmo padrão arquitetural do antigo gateway de pagamento do abyo-platform (removido) — reaproveitado quase 1:1, só trocando pagamento por mensageria.

- **Configuração por instalação, não por env var**: tabela `whatsapp_gateway_config` (`src/core/db/schema/whatsapp.ts`) guarda, por `provider` (enum: `"meta_cloud" | "evolution"`), as credenciais cifradas (`credentialsCiphertext`, AES-256-GCM via `src/shared/lib/gateway-credentials.ts`, usa `crypto.subtle` — **não** `node:crypto`, que não roda de verdade no runtime do Worker mesmo com `nodejs_compat`) e o resultado do último teste de conexão (`lastTestOk`/`lastTestedAt`). Chave de cifragem: env var `GATEWAY_CREDENTIALS_KEY` (32 bytes, base64, uma por instalação — nome da env var não mudou, só o propósito).
- **Exatamente um provider ativo por vez** — reforçado por índice único parcial em `whatsapp_gateway_config` (`WHERE active = true`). Trocar de provider é atômico (`activate-config.ts`, via `dbTransactional.transaction`) e só é permitido depois de um teste de conexão OK — salvar credenciais novas reseta `lastTestOk` pra `false`, precisa testar de novo antes de poder ativar.
- **Tela admin `/integracoes`** — catálogo em código (`src/domain/integracoes/lib/catalog.ts`, não banco), card por provider com **aviso de risco explícito** (Evolution/não-oficial: risco de banimento do número; Meta Cloud/oficial: custo por conversa + exige template pré-aprovado), levando pra tela de detalhe (`$integrationId`) com formulário de credenciais, teste de conexão, ativação e envio de mensagem de teste.
- **Abstração `WhatsAppClient`** (`src/domain/whatsapp/lib/types.ts`) — `sendTemplateMessage`, `sendFreeformMessage`, `testConnection`. Duas implementações: `meta-cloud-client.ts` (Graph API oficial) e `evolution-client.ts` (Evolution API v2, self-hosted). Resolvida em runtime via `get-active-whatsapp-client.ts` (lê a config `active = true`, decifra, instancia o client certo; lança erro claro se nenhuma estiver ativa).
- **`sendTemplateMessage` da Evolution não é um template de verdade** — a API não tem esse conceito (não-oficial), o client faz `replace` ingênuo de `{{variavel}}` no texto e manda como mensagem solta. Meta Cloud usa o mecanismo real de template da Graph API (exige aprovação prévia pela Meta).
- **Nenhum dos dois clients foi testado contra conta/instância real** — implementados contra a documentação pública de cada API. Validar num ambiente real antes de produção.

## Automações

`schema/automacoes.ts`: tabela `automacao` (`tipo`: `"estagio" | "aniversario"`, `estagioId` nullable — só preenchido pra `tipo: "estagio"` —, `templateMensagem`, `ativo`).

- **Gatilho de estágio**: síncrono, chamado dentro de `update-estagio.ts` (ver seção "Ordens de Serviço" acima). Placeholders: `{{cliente}}`, `{{veiculo}}`, `{{placa}}`, `{{descricaoAprovacao}}`, `{{valorTotal}}`.
- **Gatilho de aniversário**: cron diário (`domain/crons/check-aniversario-cliente.ts`, chamado por `run-daily-crons.ts`) — compara só mês/dia de `cliente.dataNascimento` com a data atual via `extract()` em SQL (ignora o ano). Sem automação `"aniversario"` ativa configurada, o cron não roda nenhuma query de cliente. Placeholder: só `{{cliente}}`.
- Ambos usam `getActiveWhatsAppClient()` — sem provider WhatsApp ativo, o disparo falha e vira log/evento, nunca derruba a ação principal (mudança de estágio ou o cron inteiro, que roda outros jobs isolados por try/catch).

## RBAC

`src/core/auth/permissions.ts` define `statements` (recurso → ações possíveis). Roles guardadas em `role.permissions` (jsonb), cache em Workers KV, fallback DB. `requirePermission("recurso:acao")` em toda server function sensível. Seed de roles padrão em `src/core/db/seed.ts` — **6 roles**: Owner e Técnico (`allPermissions()`, acesso irrestrito — Técnico é suporte da plataforma), Mecânico (`ordens_servico`, `veiculos:read`, `clientes:read`, `pecas:read`, `servicos:read`), RH (`equipe:*` + `seats:read` — só visualiza o roster, não convida/desativa), Financeiro (`financeiro:*` + `ordens_servico:read` + `relatorios:read`), Estoque (`pecas:*` + `estoque:*` + `ordens_servico:read`).

Recursos atuais em `statements`: `clientes`, `veiculos`, `ordens_servico`, `pecas`, `estoque`, `crm`, `automacoes`, `equipe`, `servicos`, `seats`, `conteudo`, `relatorios`, `configuracoes`, `financeiro`. **Sem recurso `usuarios`** — existia no domínio antigo pra moderar autocadastro público de reseller (removido); toda gestão de conta hoje é convite (`seats`).

**Contas só entram via convite** (`seats/server/invite-seat.ts` → `/convite/$token` → `accept-invitation.ts`), nunca autocadastro público — o próprio wizard `/setup` (que cria o Owner) segue o mesmo padrão (`username` obrigatório, `funcionario` criado junto). Login aceita e-mail ou username no mesmo campo (`identifier`, `/login` decide qual endpoint do Better Auth chamar por heurística — tem "@" ou não).

**Recurso novo em `statements` não propaga sozinho pras roles já existentes no banco.** `allPermissions()` só roda de fato em `seedDefaultRoles()`, chamado uma única vez pelo wizard `/setup` — uma instalação já rodando fica com o `role.permissions` congelado no snapshot de quando foi seedada, e `updateRole` bloqueia edição de roles `isSystem: true` via UI. Depois de mudar `statements`, sempre rodar `scripts/sync-role-permissions.ts` (idempotente, só aditivo, nunca remove nada) contra cada ambiente, e depois invalidar o cache KV de toda role que ele reportou como alterada (o próprio script imprime os comandos `wrangler kv key delete` prontos no final).

**Três ambientes KV distintos, fácil confundir** — `DATABASE_URL` de banco e binding `CACHE_KV` de cache não andam necessariamente juntos:

| ambiente | namespace-id | comando |
| --- | --- | --- |
| produção remota | `wrangler.jsonc` (sem `-c`) | `wrangler kv key delete --binding CACHE_KV --remote "role:<id>"` |
| preview remota | `wrangler.preview.jsonc` | acrescentar `-c wrangler.preview.jsonc` |
| dev local (`pnpm dev` = `vite dev`, sem `--mode preview`) | Miniflare local (`.wrangler/state/v3/kv/`), mas com o namespace-id de **produção** — `vite.config.ts` só troca pra `wrangler.preview.jsonc` quando `mode === "preview"` | tirar `--remote` |

`.env.local` tem duas linhas `DATABASE_URL` (produção comentada, preview ativa) — scripts `tsx` sempre batem no banco que estiver descomentado ali, independente de qual KV o dev server local está usando.

## Padrões de UI estabelecidos (reusar, não reinventar)

- **Tabelas com estado na URL**: `validateSearch` (Zod) + `Route.useSearch()` + `navigate({ search: (prev) => ({...prev, campo}) })`, busca com debounce (`useDebouncedValue`, `shared/hooks/use-debounce.ts`) num `useEffect` que só navega quando o valor debounced diverge do que já está na URL
- **`DataTable`** (`src/shared/components/ui/data-table.tsx`) — props `getRowId`, `rowSelection`/`onRowSelectionChange`, `enableRowSelection?: (row) => boolean`, `pagination`
- **`PageContainer`/`PageHeader`** — layout padrão de toda página
- **AlertDialog fora do DropdownMenu** — para ações destrutivas em linha de tabela: dialogs como irmãos fora da árvore do `DropdownMenu` (não dentro), controlados por estado `confirming`, evita desmontar ao fechar dropdown
- **CRUD de catálogo (peça/serviço/veículo/cliente)**: schema Zod em `schemas/`, server functions em `server/` (`create-x`/`update-x`/`delete-x`/`get-x`/`list-x`), hooks TanStack Query em `hooks/use-x.ts`, form reusado entre criar/editar em `components/x-form.tsx`, colunas+row-actions em `components/x-columns.tsx`/`x-row-actions.tsx`, rotas `gerenciar-x/{index,novo,$xId}`
- **Dinheiro sempre em centavos** (`XCentavos`), `CurrencyInput`/`formatCentsToBRL` (`shared/components/ui/currency-input.tsx`) — nunca reais em float
- **Preço calculado nunca aceito do client** — mesmo padrão em `peca.precoVendaCentavos` (Fase 5) e `ordem_servico_item_peca.precoUnitarioCentavos` (Fase 7): schema Zod recebe só os inputs (custo+margem, ou `pecaId`+`quantidade`), servidor recalcula/relê e grava o resultado

## Migrations — cuidado com drizzle-kit

Adicionar coluna nova E remover coluna antiga na mesma tabela, no mesmo diff, dispara prompt interativo do drizzle-kit ("é rename?") que quebra em ambiente não-TTY (`Interactive prompts require a TTY terminal`). Solução: separar em duas migrations/dois ciclos `pnpm db:generate` + `pnpm db:migrate` — primeiro só adiciona, depois só remove.

A pasta `drizzle/` herdada do abyo-platform (42 migrations do domínio antigo) foi apagada por completo. `0000_messy_daredevil.sql` é a migration fundacional do domínio de oficina — já aplicada ao Neon de desenvolvimento (26 tabelas). Antes de gerar essa migration, uma limpeza final de schema tirou tabelas/colunas que tinham sobrevivido às Fases 0-11 sem consumidor nenhum: `plan`/`subscription`/`commission`/`withdrawal`/`user_balance`/`acao`/`coupon`/`service_request*`/`public_submission`/`video_aula`/`push_subscription`/`license_state`/`license_cycle` (tabelas inteiras) e `user.referralCode`/`referredBy`/`commissionsSuspended`/`pixKey`, `instance_settings.publicSignupEnabled`/`signupClosedMessage`/`trialDurationDays` (colunas) — nenhuma tinha um único `schema.X` referenciado fora do próprio arquivo de definição. `notification`/`notificationTypeEnum` sobreviveu (movida de `rede.ts` pra `notificacoes.ts` própria) porque o sino de notificação (`domain/notificacoes/`) ainda lê a tabela, mesmo sem nada escrevendo nela hoje — enum reduzido a `["sistema"]` até alguém religar o sino em eventos do domínio novo.

## Disciplina de verificação (sempre, antes de considerar tarefa pronta)

1. `pnpm exec tsc --noEmit`
2. `pnpm exec biome check --write <arquivos tocados>`
3. `pnpm build` (também regenera route tree do TanStack Router)
4. Para lógica de servidor nova que mexe em dinheiro/dados sensíveis: script descartável `tsx --env-file=.env.local scripts/tmp-*.ts` batendo no Neon real, sempre limpando tudo depois (deletar linhas criadas, confirmar zero sobra, apagar o script)

## Plano de implementação por fases

Ver `.claude/plans/garagem-saas-implementacao.md` para o roteiro completo (Fase 0 a 11: remoção do domínio antigo → RBAC → catálogo → clientes → veículos → peças/estoque → equipe → ordens de serviço → CRM/kanban → WhatsApp → automações → documentação). **Todas as 12 fases foram executadas** — cada uma tem uma seção "EXECUTADA" registrando desvios reais em relação ao texto original do plano, vale mais que o texto planejado quando os dois divergirem.

## Modo de resposta do usuário

Usuário pode ativar "caveman mode" (`/caveman:caveman`) — respostas terse, sem artigos/filler, fragmentos ok, termos técnicos exatos, código/commits/segurança sempre normais. Persiste até "stop caveman"/"normal mode".
