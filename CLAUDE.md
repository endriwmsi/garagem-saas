# Garagem SaaS — SaaS de gestão para oficinas mecânicas

Documentação de contexto do projeto — para orientar trabalho em sessões futuras.

## O que é

Plataforma single-tenant (uma instalação por oficina contratante) de gestão de oficina mecânica, com:
- Ordem de Serviço (OS) como entidade central: cliente + veículo + diagnóstico + orçamento (itens de serviço + peças) + prazo, com mecânico responsável atribuído automaticamente (menos ocupado) e um painel kiosk (`/painel-mecanicos`) pra avançar etapa por PIN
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
- `src/domain/equipe/` + `src/domain/seats/` — **um funcionário é um `user` com `accountType: "seat"`**, criado via convite (`seats/server/accept-invitation.ts`), nunca autocadastro público. `funcionario` (`schema/equipe.ts`) é 1:1 com `user` via `userId`, guarda `salarioFixoCentavos`/`valorHoraCentavos` (nullable) e `pinHash` (nullable, PIN do painel de mecânicos — ver seção "Ordens de Serviço") — criado automaticamente junto da conta (no aceite de convite e no wizard `/setup` pro Owner). `roleId` mora em `user`, não duplicado em `funcionario`. Tela `/gerenciar-equipe` mistura convite/listagem/desativação (`seats`) com edição de remuneração e PIN (`equipe`, dialog `RemuneracaoDialog`).
- `src/domain/servicos/` + `gerenciar-servicos/` — catálogo (nome, categoria em texto livre, preço base, tempo estimado em minutos). Sem form builder dinâmico, sem gate por plano/associação — eram específicos do domínio antigo. Campos `isRecorrente` + `intervaloDiasRecomendado` (`schema/catalog.ts`, obrigatório quando `isRecorrente`) alimentam o cron de manutenção recorrente (ver "Automações"). Item de serviço na OS pode ser cobrado por preço base **ou** por tempo trabalhado (`minutosTrabalhados` × `instance_settings.valorHoraCentavos`, resolvido no servidor em `create-ordem-servico.ts`).
- `src/domain/ordens-servico/` — núcleo do produto, ver seção própria abaixo.
- `src/domain/crm/` — `estagio_funil` (nome/ordem/cor), tela `/gerenciar-crm` com kanban (`components/kanban-board.tsx` + `kanban-column.tsx` + `kanban-card.tsx`) e config de estágios (`EstagiosManager`, reordena por botões ↑/↓, não drag). `deleteEstagio` recusa apagar estágio com OS nele. Ver seção "Kanban do CRM" abaixo pra detalhes de implementação do drag-and-drop.
- `src/domain/whatsapp/` + `src/domain/integracoes/` — ver seção "WhatsApp plugável" abaixo.
- `src/domain/automacoes/` + `src/domain/crons/` — motor de gatilho de WhatsApp (`tipo`: `estagio` | `aniversario`) + crons diários (aniversário, manutenção recorrente), ver seção "Automações" abaixo.
- `src/domain/roles/`, `src/domain/setup/` — RBAC e wizard de primeira instalação, ver seção "RBAC" abaixo.
- `src/domain/dashboard/`, `src/domain/changelog/`, `src/domain/feedback/`, `src/domain/contato/` — infra genérica herdada, sem mudança de escopo.
- `src/domain/docs/` + `src/routes/(public)/docs/` — guia público de uso da oficina (rota `/docs`, sem login), voltado a atendentes/gerentes/mecânicos, sem jargão técnico. `conteudo-guia.ts` é a **fonte única** do texto (Markdown); `/docs` renderiza via `mini-markdown.tsx` (renderizador mínimo autoral, sem lib) e `/docs/raw` mostra o mesmo texto puro pra copiar em ferramentas de IA. Ver seção "Documentação — manter sincronizada".

## Ordens de Serviço

Entidade central (`schema/ordens-servico.ts`): `ordem_servico` + `ordem_servico_item_servico` + `ordem_servico_item_peca` + `ordem_servico_evento` (timeline).

- **Criação é transacional de ponta a ponta** (`create-ordem-servico.ts`, `dbTransactional.transaction`): insere a OS, os itens de serviço, os itens de peça, a baixa de estoque (`movimentacao_estoque` tipo `saida`) e o evento "criada" — tudo ou nada. Nasce no primeiro `estagio_funil` por `ordem` (não tem estágio fixo "inicial", é sempre o de menor `ordem`).
- **Preço de peça nunca vem do client** — `create-ordem-servico.ts` recebe só `pecaId`+`quantidade`, relê `peca.precoVendaCentavos` no servidor e trava esse valor no item da OS (`precoUnitarioCentavos`). Não recalcula se a margem da peça mudar depois.
- **Edição pós-criação é limitada de propósito**: só `diagnostico`/`descricaoAprovacao`/`mecanicoResponsavelId`/`prazoEstimado` são editáveis depois (`update-detalhes.ts`). Itens de serviço/peça ficam travados — mexer neles exigiria reconciliar a baixa de estoque já feita (estornar e rebaixar), não implementado. Orçamento adicional depois de criada é, hoje, um problema em aberto (provavelmente um fluxo de "aditivo" no futuro, não edição dos itens existentes).
- **Mudança de estágio** (`update-estagio.ts` → `lib/mover-estagio.ts`) grava evento na timeline, atualiza `estagioAlteradoEm` e dispara `dispatchEstagioAutomacao` (`domain/automacoes`) — nunca lança: falha de automação (sem provider WhatsApp ativo, sem telefone do cliente, erro de rede) vira evento `tipo: "automacao"` na timeline, não erro pra quem mudou o estágio. A lógica de mover estágio é compartilhada entre o kanban (`update-estagio.ts`, qualquer seat com `ordens_servico:update` pode mover qualquer OS) e o avanço via painel de mecânicos (`avancar-etapa-kiosk.ts`, ver abaixo).
- **Impressão/PDF**: rota `gerenciar-ordens-servico/$ordemServicoId/imprimir` sem chrome do dashboard (sidebar/header/dock escondidos via classe `print:hidden`, aplicada em `(dashboard)/route.tsx`), dispara `window.print()` sozinha ao carregar — "Salvar como PDF" fica a cargo do navegador. Decisão deliberada pra não reintroduzir lib de PDF nem lidar com runtime Node no Worker.
- `mecanicoResponsavelId` referencia `funcionario.id` (não `user.id` direto), sem `onDelete` — permitido `null`, revisar quando existir fluxo de desligar funcionário. **`funcionario.id` ≠ `user.id`** — o form de criação de OS filtra o select por `role.name === "Mecânico"` e envia `funcionarioId` (não `seat.id`), atenção se algum código novo tentar comparar OS com o usuário logado direto.

### Atribuição automática de mecânico

`domain/ordens-servico/lib/pick-mecanico.ts`, chamado dentro da transação de `create-ordem-servico.ts` sempre que `mecanicoResponsavelId` não vem preenchido no form (campo é opcional, "deixe em branco para atribuição automática").

- Considera "ocupado" todo funcionário com role `"Mecânico"` (`role.name`, não editável por ser `isSystem: true`) que tenha alguma OS fora do estágio terminal (maior `ordem` do funil) **e** que não esteja há `LIBERA_MECANICO_APOS_HORAS` (4h, hardcoded) num estágio marcado `estagio_funil.liberaMecanico` (seedado em "Pronto"). Passado esse tempo nesse estágio, o mecânico volta a contar como disponível mesmo sem ter concluído a OS.
- Escolhe o funcionário com menor contagem de OS ocupadas; empate desempatado por quem está mais perto de terminar (maior `ordem` de estágio entre as OS ocupadas), empate residual pelo mais antigo cadastrado (`funcionario.createdAt`).
- Sem nenhum funcionário com role Mecânico, retorna `null` — OS nasce sem responsável, mesmo comportamento de antes quando ninguém era selecionado manualmente.

### Painel de mecânicos (kiosk) e PIN

Rota `/painel-mecanicos` — pensada pra um único computador compartilhado na oficina, logado numa conta normal (exige sessão, permissão `ordens_servico:read`), com refetch automático (`usePainelMecanicos`, 20s) pra ficar sempre atualizada sem interação.

- Um card por mecânico (`list-painel-mecanicos.ts`) com as OS não-terminais atribuídas a ele, estágio atual e há quanto tempo está nele.
- Avançar etapa (sempre pro próximo estágio por `ordem`, nunca escolha livre) exige o PIN do funcionário — `avancar-etapa-kiosk.ts` verifica que quem está avançando é de fato o `mecanicoResponsavelId` da OS (diferente do kanban, que não checa ownership) e confere o PIN contra `funcionario.pinHash`.
- **PIN não é senha de conta** — é só identificação de quem está no computador compartilhado. Hash com salt via PBKDF2/`crypto.subtle` (`domain/equipe/lib/pin.ts`, mesmo motivo de não usar `node:crypto` da seção WhatsApp abaixo), 4 a 6 dígitos. Definido por Owner/RH (`equipe:manage_salario`) na mesma dialog de remuneração (`RemuneracaoDialog`), write-only — nunca exibido depois de salvo.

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

**Cron de manutenção recorrente** (`domain/crons/check-manutencao-recorrente.ts`, também chamado por `run-daily-crons.ts`): pra cada `services.isRecorrente`, verifica por veículo se passou do `intervaloDiasRecomendado` desde a última execução (`lib/recurring-service-status.ts`) e insere uma linha em `notification` (`type: "manutencao_recorrente"`, sino da UI — **não** manda WhatsApp) pro `user` do mecânico responsável do veículo; sem mecânico na OS recorrente, cai pro mecânico da OS mais recente daquele veículo. Cooldown de 7 dias (hardcoded) por `veiculoId:servicoId` evita reenviar todo dia. É o primeiro consumidor real da tabela `notification` — `notificationTypeEnum` = `["sistema", "manutencao_recorrente"]`.

Crons rodam pelo `scheduled()` do Worker (`src/worker.ts`), agendado em `wrangler.jsonc` `triggers.crons` (`0 3 * * *`, diário 03:00 UTC).

## Kanban do CRM

`domain/crm/components/kanban-board.tsx` (orquestração/DnD) + `kanban-column.tsx` + `kanban-card.tsx`. Usa `@dnd-kit/core` + `@dnd-kit/sortable` de verdade (`SortableContext`/`useSortable`/`DragOverlay`), não `useDraggable`/`useDroppable` cru — a versão crua não dava feedback de reordenação nem drag suave.

- **Estado local por coluna** (`ColumnsState = Record<estagioId, OrdemServicoListItem[]>`), sincronizado do servidor via `useEffect` sobre `[estagios, ordensServico]`. Servidor não guarda ordem dentro do estágio (`ordem_servico` não tem coluna `ordem`/`posicao`) — reordenar dentro da mesma coluna é só visual, volta a ordenar por `createdAt` no próximo refetch. Só a troca de estágio persiste (`useUpdateEstagio`).
- **`onDragOver` só mexe em estado ao trocar de coluna** — dentro da mesma coluna, o próprio `SortableContext` já anima a reordenação via transform, sem tocar React state. Mexer em estado a cada `onDragOver` dentro da mesma coluna muda o layout a cada chamada, desloca o card sob o cursor, dispara `onDragOver` de novo com um alvo diferente — ping-pong infinito que estoura "Maximum update depth exceeded" do React. Ao cruzar de coluna, a posição de entrada usa a direção do cursor (`active.rect.current.translated.top` vs. centro do `over.rect`) em vez do índice cru do item sobrevoado — é o padrão oficial multi-container do dnd-kit, evita o mesmo ping-pong nessa transição pontual. Posição final é resolvida só no drop (`handleDragEnd`, via `arrayMove`).
- **`DragOverlay`** usa a largura real do card capturada em `handleDragStart` (`event.active.rect.current.initial.width`), não uma largura fixa — card fixo tipo `w-72` fica mais largo que o slot real da coluna (padding + gutter do scroll) e "cresce" visualmente ao arrastar.
- **Cores de estágio não usam `estagio.cor` (hex livre do color picker) como classe Tailwind** — isso nunca funcionou (hex não é nome de classe). `stageColor(estagio.id)` faz hash determinístico numa paleta fixa Tailwind (`bg-blue-500`/`violet`/`amber`/`emerald`/`rose`/`cyan`), mesmo padrão do `tagColor()` do card pras tags de serviço — garante contraste em ambos os temas sem depender de token semântico por estágio.
- **Tags do card**: nomes dos itens de serviço da OS (agregados via `array_agg` em `list-ordens-servico.ts`) + nome do mecânico responsável (join `funcionario`+`user` por `mecanicoResponsavelId`), cor por hash igual ao estágio.
- **Contraste card/coluna, tema-safe**: coluna `bg-muted/50 dark:bg-white/4`, card `bg-white dark:bg-white/6` — card sempre mais claro que a coluna nos dois temas (evita usar `bg-card`/`bg-white` nos dois lugares, que zera o contraste).
- **Scrollbar/fade**: utilities reais em `styles.css` (`scroll-fade-x`, `scroll-fade-y`, `thin-scrollbar`) — as classes `scroll-fade`/`scroll-fade-y`/`scroll-fade-4` usadas em `scroll-area.tsx`/outros cards do dashboard nunca tiveram definição CSS nenhuma (dead classes herdadas do abyo-platform, no-op). Kanban usa `scroll-fade-x` no scroll horizontal das colunas; fade vertical foi removido de propósito dos cards de cada coluna (só a lateral direita do wrapper de estágios tem fade).
- Coluna vazia mostra empty state (`border-dashed` + ícone `Inbox` + texto), e cada coluna termina num link "Nova OS" pra `/gerenciar-ordens-servico/novo`.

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

A pasta `drizzle/` herdada do abyo-platform (42 migrations do domínio antigo) foi apagada por completo. `0000_messy_daredevil.sql` é a migration fundacional do domínio de oficina — já aplicada ao Neon de desenvolvimento (26 tabelas). Antes de gerar essa migration, uma limpeza final de schema tirou tabelas/colunas que tinham sobrevivido às Fases 0-11 sem consumidor nenhum: `plan`/`subscription`/`commission`/`withdrawal`/`user_balance`/`acao`/`coupon`/`service_request*`/`public_submission`/`video_aula`/`push_subscription`/`license_state`/`license_cycle` (tabelas inteiras) e `user.referralCode`/`referredBy`/`commissionsSuspended`/`pixKey`, `instance_settings.publicSignupEnabled`/`signupClosedMessage`/`trialDurationDays` (colunas) — nenhuma tinha um único `schema.X` referenciado fora do próprio arquivo de definição. `notification`/`notificationTypeEnum` sobreviveu (movida de `rede.ts` pra `notificacoes.ts` própria) e o sino (`domain/notificacoes/`) hoje é alimentado de fato pelo cron de manutenção recorrente — `notificationTypeEnum` = `["sistema", "manutencao_recorrente"]` (ver "Automações").

## Documentação — manter sincronizada (sempre que mudar comportamento)

Toda mudança que altere **comportamento observável do produto** (fluxo de OS, regra de atribuição de mecânico, estoque/preço, etapas do CRM, automações de WhatsApp, painel de mecânicos/PIN, permissões/roles, login/convite, impressão) exige, no mesmo PR, atualizar **as duas** documentações:

1. **Especificação técnica** — este `CLAUDE.md` (a seção do domínio afetado e, quando for o caso, a subseção "EXECUTADA" do plano em `.claude/plans/garagem-saas-implementacao.md`). Mantém o nível de detalhe técnico atual (nomes de arquivo, tabelas, decisões e trade-offs).
2. **Guia público do usuário** — `src/domain/docs/conteudo-guia.ts` (`GUIA_MARKDOWN`), que alimenta `/docs` e `/docs/raw` de uma vez só. Linguagem para o operador da oficina, **sem jargão de programação** (nada de nome de tabela, arquivo, hook ou termo de framework). Se o passo a passo do tutorial ("um carro do começo ao fim") deixou de refletir a realidade, corrigir também.

Antes de escrever qualquer das duas, **pesquisar uma referência** sobre o que está sendo mudado — doc oficial da lib/API envolvida (TanStack, Drizzle, Better Auth, Meta Cloud API, Evolution API, dnd-kit etc.) ou o código já existente do próprio repo que resolve problema análogo — e citar a fonte consultada na descrição do PR/commit. Não documentar de memória.

Regra prática: se a explicação de uma mudança para um mecânico ou atendente seria diferente de hoje, o guia público está desatualizado. Se a explicação para a próxima sessão de IA seria diferente, o `CLAUDE.md` está desatualizado. Mudança puramente interna (refactor sem efeito visível, ajuste de tipo, correção de bug que restaura o comportamento documentado) não toca o guia público, mas pode ainda exigir nota no `CLAUDE.md`.

## Disciplina de verificação (sempre, antes de considerar tarefa pronta)

1. `pnpm exec tsc --noEmit`
2. `pnpm exec biome check --write <arquivos tocados>`
3. `pnpm build` (também regenera route tree do TanStack Router)
4. Para lógica de servidor nova que mexe em dinheiro/dados sensíveis: script descartável `tsx --env-file=.env.local scripts/tmp-*.ts` batendo no Neon real, sempre limpando tudo depois (deletar linhas criadas, confirmar zero sobra, apagar o script)
5. Se a mudança alterou comportamento observável do produto: aplicar a seção "Documentação — manter sincronizada" — pesquisar referência, atualizar `CLAUDE.md` e `src/domain/docs/conteudo-guia.ts`, e revalidar do passo 1 (o guia entra no `pnpm build`)

## Plano de implementação por fases

Ver `.claude/plans/garagem-saas-implementacao.md` para o roteiro completo (Fase 0 a 11: remoção do domínio antigo → RBAC → catálogo → clientes → veículos → peças/estoque → equipe → ordens de serviço → CRM/kanban → WhatsApp → automações → documentação). **Todas as 12 fases foram executadas** — cada uma tem uma seção "EXECUTADA" registrando desvios reais em relação ao texto original do plano, vale mais que o texto planejado quando os dois divergirem.

## Modo de resposta do usuário

Usuário pode ativar "caveman mode" (`/caveman:caveman`) — respostas terse, sem artigos/filler, fragmentos ok, termos técnicos exatos, código/commits/segurança sempre normais. Persiste até "stop caveman"/"normal mode".
