# Plano de implementação — Garagem SaaS

Baseado em `BRIEFING.md` (todas as perguntas em aberto respondidas). Cada fase tem objetivo, passos e critério de "pronto". Ordem pensada pra manter o app buildável a cada fase (nunca ficar um período longo sem `pnpm build` passar).

Convenção de nome de rota: seguir o padrão já usado no clone (`gerenciar-clientes`, `gerenciar-equipe` já existem como pastas de rota admin, mesmo a pasta de domínio ainda se chamar diferente) — nome de rota no plural em português, direto.

## Itens fora da numeração de fases (pedidos avulsos do usuário, executados 2026-08-17)

- **Migrations do abyo-platform removidas** — pasta `drizzle/` inteira apagada (42 migrations + snapshots, nenhuma nunca rodou contra um banco desta instalação). Próximo `pnpm db:generate` cria a migration `0000` do zero, já refletindo o schema simplificado das Fases 0-2. Ainda não rodado — sem `DATABASE_URL` configurado neste ambiente.
- **Login por username, além de e-mail/senha** — plugin `username` do Better Auth (`src/core/auth/config.ts`), colunas `username`/`displayUsername` em `schema/auth.ts` (`user` table). `loginSchema` virou um campo único `identifier`; `/login` decide `signIn.email` vs `signIn.username` por heurística (`identifier.includes("@")`). Convite de equipe (`/convite/$token`, `accept-invitation.ts`) agora pede `username` no aceite — é obrigatório pra toda conta nova (não dá pra criar sem, diferente de deixar em branco pra editar depois).

---

## Fase 0 — Remoção do que não serve

Objetivo: tirar do repo tudo que é 100% específico do domínio antigo (recuperação de crédito) e o PWA inteiro, antes de criar código novo em cima. Fazer em commits separados por grupo, pra facilitar reverter se algo depender de mais coisa do que parece.

**Domínios a apagar** (`src/domain/`): `acoes`, `assinaturas`, `associacoes`, `aulas`, `comissoes`, `consulta-publica`, `cupons`, `fichas` (mecanismo de extração xlsx+zip — mantém só o *padrão* de tabela/CRUD como referência mental, não o código), `gateways` + `integracoes` (a parte de pagamento — `/integracoes` some por enquanto, volta na Fase 9 já como catálogo de WhatsApp), `onboarding`, `push`, `preenchimento-publico`, `rede`, `saques`, `seats` (licenciamento — decisão: remover), `planos`, `precos` (páginas de marketing do próprio abyo, fora do escopo do MVP).

**Rotas correspondentes** em `src/routes/(dashboard)/(admin)/`: `gerenciar-acoes`, `gerenciar-associacoes`, `gerenciar-aulas`, `gerenciar-cupons`, `gerenciar-planos`, `gerenciar-rede`, `integracoes` (recriada na Fase 9), e as não-admin `minha-rede`, `saldo`, `aulas`.

**Schema Drizzle** (`src/core/db/schema/`): `aulas.ts`, `gateways.ts`, `planos.ts`, `push.ts`, `rede.ts` somem; `envios.ts` é substituído pela Fase 7 (OS); `inatividade.ts` avaliar se ainda faz sentido (era ligado a comissão/rede — provavelmente some junto).

**PWA** (pedido explícito): `vite.sw.config.ts`, dependência `serwist`, `@block65/webcrypto-web-push`, `VAPID_*`, manifest e ícones em `public/`, fluxo de "adicionar à tela inicial".

**RBAC**: em `src/core/auth/permissions.ts`, tirar de `statements` os recursos que não existem mais: `acoes`, `financeiro` (recriado na Fase 1 com escopo novo), `planos`, `assinaturas`, `rede`, `aulas`, `seats`. Isso já antecipa a Fase 1, mas precisa acontecer junto pra não sobrar `tsc` quebrado.

**Passos**:
1. Apagar pastas de domínio e rotas listadas acima.
2. Rodar `pnpm exec tsc --noEmit` e seguir os erros — cada import quebrado aponta o próximo lugar a limpar (mesmo método já usado na renomeação `envios`→`solicitacoes` documentada no `CLAUDE.md`).
3. Gerar migration Drizzle removendo as tabelas correspondentes (`pnpm db:generate`), revisar o SQL gerado a mão antes de aplicar.
4. Remover dependências do `package.json` que ficaram órfãs (`serwist`, `@block65/webcrypto-web-push`, o que mais o `tsc`/build acusar).

**Pronto quando**: `pnpm exec tsc --noEmit` limpo, `pnpm build` passa, app sobe local só com `auth`, `roles`, `settings`, `setup`, `dashboard` (vazio/quebrado de conteúdo, tudo bem), `changelog`, `crons`, `members`, `contato`, `feedback`, `notificacoes` (sem canal push).

**EXECUTADA — 2026-08-17. Desvios em relação ao texto acima, registrados aqui porque mudam o ponto de partida das fases seguintes:**

- **`seats` foi mantido, não apagado.** O nome colidia com dois conceitos diferentes: a pasta `src/domain/seats/` é na verdade o mecanismo de convite de usuário do dashboard (convidar por e-mail, escolher role, aceitar convite) — é exatamente como Dono/RH vão dar acesso a Mecânico/RH/Financeiro/Estoque na Fase 1. Só a *licença* (`LICENSE_KEY`, `core/license/*`, `requireValidLicense`/`requireSeatCapacity`/`requireUserCapacity`) foi removida — a pasta `core/license/` inteira, e todo call-site que a importava (roles, seats, members, servicos, rotas de registro/gerenciar-usuários/admin) foi limpo, mas o fluxo de convite em si continua de pé.
- **`src/domain/solicitacoes/` e suas 4 rotas foram apagadas na Fase 0, não só na Fase 7.** Ficou inviável manter funcionando sem `gateways` (PIX)/`precos`/`cupons`/`acoes`, que já tinham ido embora — qualquer patch seria jogado fora mesmo quando a Fase 7 reescrevesse do zero. `/gerenciar-solicitacoes` e `/controle-financeiro` (comissão/saque) também saíram junto.
- **`/gerenciar-clientes` (antiga tela baseada em `fichas`) foi apagada**, não só o domínio `fichas`. Fica 404 até a Fase 3 recriar como CRUD de verdade.
- **O catálogo de serviço "member navega e solicita" foi removido por completo** (`ServiceCard`, `ServicesShortcutCard`, rota `/servicos` member-facing, `listActiveServices`/`getServiceForRequest`/`service-plan-access.ts`, campos de `associacaoId`/disponibilidade-por-plano do `ServiceForm`) — não tinha mais consumidor depois que `solicitacoes` caiu, e não existe conceito de member/cliente-final autosserviço no domínio novo (confirmado: cliente final não acessa a plataforma). O que sobrou de `servicos` é só o admin CRUD (`gerenciar-servicos`), que a Fase 2 vai simplificar mesmo assim.
- **`MemberDashboard` e `SeatDashboard` foram apagados inteiros** (KPIs de comissão/rede/assinatura, sem nenhum equivalente novo) — `/dashboard` hoje é um placeholder (saudação + card de avisos), conforme o próprio critério de "pronto" acima já previa. Cards órfãos junto: `latest-acoes-card`, `latest-solicitacoes-card`.
- **Aba "Assinatura" removida de `/configuracoes`** (`ProfileOverview` perdeu `subscriptionContent`/`isSubscriptionActive`), e o gate de acesso por assinatura no layout `(dashboard)/route.tsx` (`SubscriptionAccessOverlay`) também saiu — sem cobrança no sistema, não tem o que bloquear.
- **`src/domain/dashboard/lib/constants.ts` (nav do sidebar) ainda não foi tocado** — continua com `url`/`permission` apontando pra rotas e recursos de RBAC que não existem mais (`acoes:read`, `planos:read`, `rede:read`, `fichas:read`, `aulas:read`, links pra `/gerenciar-acoes` etc). Não quebra `tsc` porque `NavItem.permission`/`url` são tipados frouxos (`string`/`PermissionString` genérico), mas o menu lateral está mostrando lixo até a Fase 1 reescrever `statements` — reescrever `constants.ts` junto quando isso acontecer.
- **`scripts/*.ts` é gitignorado** (script descartável, não versionado) — os um-off do domínio antigo (`migrate-*-from-old-db`, `backfill-commission-paid-status`, `issue-licence`, `notify-terms-update`) foram apagados direto com `rm`, não `git rm`, então não aparecem no diff.
- Dependências órfãs removidas do `package.json`: `serwist`, `@block65/webcrypto-web-push`, `@xyflow/react` (só `rede` usava), `fflate` (só `fichas` usava). `xlsx`, `jspdf`/`pdf-lib`/`pdfjs-dist` foram mantidas — ainda em uso por `members`/`servicos` (o form builder antigo de `servicos` só é removido de fato na Fase 2).
- Schema Drizzle **não foi tocado** (`aulas.ts`, `gateways.ts`, `planos.ts`, `push.ts`, `rede.ts` continuam existindo) — o texto original desta fase previa apagar já, mas isso exigiria primeiro remover toda referência a `schema.subscription`/`schema.plan`/`schema.servicePlan` etc. espalhada em `members`/`servicos`, o que não coube em Fase 0 sem também antecipar a Fase 2/6. Nenhuma migration foi gerada. Isso é a maior pendência que sobrou — a próxima fase que mexer em RBAC ou catálogo precisa decidir se limpa o schema física antes ou junto.

---

## Fase 1 — RBAC novo

Objetivo: `statements` novo pros papéis reais de oficina, seed de roles padrão.

Papéis confirmados: **Dono/Admin** (tudo), **Mecânico**, **RH**, **Financeiro**, **Estoque**. Recursos previstos em `statements` (nome final ajustável durante a implementação, mas granularidade é essa):

```ts
export const statements = {
  clientes: ["read", "create", "update", "delete"],
  veiculos: ["read", "create", "update", "delete"],
  ordens_servico: ["read", "create", "update", "delete", "approve", "notify"],
  pecas: ["read", "create", "update", "delete"],
  estoque: ["read", "manage"], // entrada/saída manual de estoque
  servicos: ["read", "create", "update", "delete"], // catálogo
  equipe: ["read", "create", "update", "delete", "manage_salario"],
  financeiro: ["read", "manage"], // faturamento, custos de OS
  crm: ["read", "manage"], // configurar estágios do funil
  automacoes: ["read", "manage"],
  configuracoes: ["manage"],
  relatorios: ["read"],
} as const satisfies Record<string, readonly string[]>;
```

Mapeamento sugerido por role (ponto de partida, ajustar com o usuário na hora):
- **Mecânico**: `ordens_servico:read/update`, `veiculos:read`, `clientes:read`, `pecas:read`, `servicos:read`. Não vê `financeiro`/`equipe:manage_salario`.
- **Estoque**: `pecas:*`, `estoque:manage`, `ordens_servico:read`.
- **RH**: `equipe:*` (inclusive salário), sem acesso a `ordens_servico`/`financeiro` de faturamento.
- **Financeiro**: `financeiro:*`, `ordens_servico:read`, `relatorios:read`.
- **Dono/Admin**: tudo (`allPermissions()`).

**Passos**:
1. Reescrever `src/core/auth/permissions.ts` com o `statements` acima.
2. Atualizar `seedDefaultRoles()` (`src/core/db/seed.ts`) com as 5 roles e o mapeamento.
3. Como não existe instalação em produção ainda pra esse produto novo, não precisa do `scripts/sync-role-permissions.ts` — só relevante depois que a primeira instalação real for pro ar e o `statements` mudar de novo.

**Pronto quando**: wizard `/setup` cria as 5 roles corretas, `requirePermission` funcionando em pelo menos uma server function de teste.

**EXECUTADA — 2026-08-17.** `statements` final ficou com `usuarios`, `seats`, `conteudo`, `relatorios` além do previsto acima — são recursos de infra genérica (gestão de conta/convite/changelog/avisos) que continuavam com consumidor real (`members`, `roles`, `changelog`, `dashboard`) e precisavam de um lugar no novo `statements`, não só os 12 recursos do domínio de oficina. `envios`, `acoes`, `fichas`, `planos`, `assinaturas`, `rede`, `aulas` saíram de vez (zero consumidor depois da Fase 0). Desvios:

- **6 roles, não 5**: mantive `Técnico` (suporte da plataforma, `allPermissions()`) igual ao abyo-platform — é infra de suporte, não específico do domínio antigo. Não criei `Admin` separado do `Owner` (usuário já disse "Dono/Admin (tudo)" como um papel só) nem mantive `Operador`/`Visualizador` do abyo — sem pedido explícito pra eles no domínio novo, ficam pra alguém pedir se precisar.
- **Nav lateral/dock/busca reescritos junto** (`dashboard/lib/constants.ts` + `nav-main.tsx`/`mobile-dock.tsx`/`page-search.tsx`) — tinha que mudar mesmo (usava permissões que sumiram), e de caminho colapsei a distinção `SEAT_*`/`MEMBER_*` pra uma lista única (`NAV_ITEMS`/`DOCK_ITEMS`): não existe mais portal de member/cliente-final, todo usuário com dashboard é equipe da oficina. Menu ficou reduzido a Dashboard/Serviços/Usuários/Roles/Minha Equipe/Changelog/Feedback — entradas novas (Clientes, Veículos, OS, Peças, Estoque, CRM, Automações, Integrações) entram conforme cada fase cria a rota.
- `scripts/sync-role-permissions.ts` não foi rodado (nenhuma instalação real ainda) — só o type-check dele foi corrigido na Fase 0.
- `tests/core/auth/permissions.test.ts` atualizado pros recursos novos (`servicos` no lugar de `envios`). Suíte roda limpa: 37 passed — a suíte `referral-code.test.ts` falha por falta de `DATABASE_URL` no ambiente local, pré-existente, não é regressão desta fase.
- Schema Drizzle ainda não foi limpo (mesma pendência registrada no fim da Fase 0).

---

## Fase 2 — Catálogo de serviços (simples)

Objetivo: substituir form builder dinâmico por catálogo simples. Decisão já tomada (pergunta 4 do briefing): sem campos dinâmicos.

Campos: nome, categoria, descrição curta, preço padrão, tempo estimado (minutos/horas). Vira item selecionável na Fase 7 (OS).

**Passos**: reescrever `src/domain/servicos/` (schema `catalog.ts` provavelmente reaproveitável em grande parte, tirar a parte de campos dinâmicos/form builder), CRUD simples seguindo padrão `DataTable`.

**Pronto quando**: CRUD de serviço funcionando, listagem com `DataTable` + busca.

**EXECUTADA — 2026-08-17.** Schema `services` simplificado pra `title, slug, description, category (texto livre, sem enum), basePriceInCents, estimatedMinutes, isActive, order`. Apagadas as tabelas `associacao`, `formField`, `userServicePrice`, `servicePlan` do `catalog.ts`, e `serviceRequestFieldValue` de `envios.ts` (única consumidora de `formField` fora de `catalog.ts`). Componentes/servidor de form builder, capa, template de assinatura/documento removidos por completo (`field-array-editor`, `document-field-editor`, `icon-picker`, `cover-image-uploader`, `document-template.ts`, `signature-template.ts`, `reorder-fields.ts`, `get-cover-upload-url.ts`, `service-plan-access.ts`).

**Desvio grande descoberto no meio da fase**: ao mexer em `create-service.ts` achei que `#/core/license/` (licenciamento) **não tinha sido removido de fato** nas Fases 0/1 — só alguns call-sites foram desligados, a pasta e o resto dos usos continuavam de pé (`requireCreationAllowed` em `create-service.ts`, `requireValidLicense` em `create-role.ts`/`update-role.ts`, `getLicenseStatus` no layout admin). Aproveitei pra fechar isso de vez: pasta `src/core/license/` inteira apagada, todo call-site limpo.

Isso expôs outra pendência: o `LICENSE_KEY`/licença gate estava enroscado no **fluxo público de autocadastro de member** (`/register`), que também é 100% do domínio antigo (rede de indicação, CPF/CNPJ, plano padrão na conta nova) e sem equivalente no domínio novo — confirmado que **cliente final não acessa a plataforma** e que contas de equipe entram só via convite (`seats`, Fase 1). Removido o fluxo inteiro: rota `/register`, `registerMember`/`useRegisterMember`, `registerSchema`, rota `/cadastro-completo` (tela de "aguardando aprovação" pós-cadastro, sem sentido pra convite — convite já entra `approved: true`), link "Crie uma aqui" no `/login`.

**Cuidado, quase deletei fluxo ainda vivo**: `/verify-email` (OTP de confirmação de e-mail) parecia só servir o `/register` deletado, mas na real é infra genérica do Better Auth (`requireEmailVerification: true`) — continua sendo o caminho que `/login` usa quando pega o erro `EMAIL_NOT_VERIFIED`, e isso **também acontece com contas criadas por convite de equipe** (`acceptInvitation` não marca `emailVerified`). Restaurado (`verifyEmailSchema`, `OTP_ERROR_MESSAGES`, componente `input-otp`, dependência `input-otp`), só troquei o destino pós-confirmação de `/cadastro-completo` (deletado) pra `/dashboard`. **Lição pra próximas fases**: antes de apagar uma rota/hook "porque só o fluxo X usa", checar se não é infra genérica compartilhada — não só grep de import direto, mas o que dispara a navegação pra lá (aqui foi um `catch` de erro no login, não um import óbvio).

Dependências removidas por ficarem órfãs de vez: `jspdf`, `pdf-lib`, `pdfjs-dist` (só document-field-editor/submit-signature usavam, ambos já mortos).

`envios.ts` (schema de `solicitacoes`) continua existindo — `get-metrics.ts`/`get-podium.ts`/`delete-member.ts` ainda leem `schema.serviceRequest`/`schema.pixCharge` de lá. Fica pra Fase 7 (quando `ordens-servico` substitui de vez) — não quis alargar mais esta fase.

`tsc`/`build`/`biome check` limpos. Testes: 28 passed (suíte `referral-code.test.ts` continua falhando só por `DATABASE_URL` ausente no ambiente local — pré-existente).

---

## Fase 3 — Clientes

Objetivo: CRUD de cliente final da oficina.

Campos confirmados: nome, e-mail, telefone/WhatsApp, **data de nascimento** (pra automação de aniversário na Fase 10), documento (CPF/CNPJ, opcional), endereço (opcional).

**Passos**: novo domínio `src/domain/clientes/`, tabela `cliente` em schema novo (`schema/oficina.ts` ou arquivo próprio), rota `gerenciar-clientes` (já existe a pasta de rota, hoje ligada a `fichas` — vai ser reescrita).

**Pronto quando**: CRUD completo, validação Zod de e-mail/telefone/data de nascimento.

**EXECUTADA — 2026-08-17.** Domínio `src/domain/clientes/` novo (schema/server/hooks/components), tabela `cliente` em `schema/clientes.ts` própria (não reaproveitou nada de `fichas`, que já tinha sido apagado na Fase 0). Rota `gerenciar-clientes` recriada do zero (index com busca debounced por nome/telefone/documento + `DataTable`, `novo`, `$clienteId`). `dataNascimento` usa `date({ mode: "date" })`, convertido pra string `YYYY-MM-DD` na borda do formulário (`DatePicker` trabalha com `Date`, schema Zod trabalha com string). Endereço opcional (mesmos campos de `street/number/complement/neighborhood/city/uf/cep` que o `user` já tinha, por consistência). Nav lateral ganhou entrada "Clientes" (permissão `clientes:read`, que Mecânico já tinha desde a Fase 1). `tsc`/`build`/testes limpos (29 passed, mesma falha pré-existente de `DATABASE_URL`).

---

## Fase 4 — Veículos

Objetivo: cadastro de veículo vinculado a 1 cliente (N por cliente).

Campos: placa, modelo, marca, ano, km atual, `clienteId` (FK).

**Passos**: domínio `src/domain/veiculos/`, tabela `veiculo`, tela de detalhe do cliente lista os veículos dele (ou rota própria `gerenciar-veiculos` com filtro por cliente — decidir na hora conforme UX).

**Pronto quando**: CRUD completo, FK pra cliente obrigatória, veículo aparece na ficha do cliente.

**EXECUTADA — 2026-08-17.** Domínio `src/domain/veiculos/` no mesmo molde de `clientes`, tabela `veiculo` com `clienteId` FK `onDelete: cascade`. Rota própria `gerenciar-veiculos` (lista com busca por placa/modelo/nome do cliente via `innerJoin`, `novo`, `$veiculoId`) — decisão tomada: rota dedicada, não só sub-tela do cliente. Ficha do cliente (`gerenciar-clientes/$clienteId`) ganhou um card "Veículos" listando os veículos daquele cliente com link direto pra cada um e atalho "Novo veículo" que pré-preenche `clienteId` via search param (`lockCliente` trava a seleção no form pra não reparentar por engano). Nav lateral ganhou "Veículos" (permissão `veiculos:read`). `tsc`/`build`/testes limpos.

---

## Fase 5 — Peças + Estoque

Objetivo: cadastro de peça, margem de lucro e controle de saldo.

Campos peça: nome, código/SKU, categoria, **preço de custo** (valor pago) e **margem de lucro** (percentual ou valor fixo, oficina escolhe o modelo por peça ou um padrão global) — **preço de venda é sempre calculado** a partir de custo+margem, nunca digitado solto (evita preço de venda e custo saírem dessincronizados). Estoque: saldo atual, entrada manual (com motivo), baixa automática ao vincular peça numa OS (Fase 7).

**Regra de exibição**: em qualquer lugar do sistema onde o mecânico seleciona/oferta uma peça pro cliente (tabela de seleção na Fase 7, orçamento, PDF), mostrar só o **preço de venda já com a margem aplicada** — nunca o preço de custo, que é informação interna.

**Passos**: domínio `src/domain/pecas/`, tabelas `peca` (com `precoCustoCentavos`, `margemPercentual` ou `margemFixaCentavos`, coluna gerada/computada `precoVendaCentavos` — ou calculado em query, decidir na implementação) + `movimentacao_estoque` (histórico de entrada/saída, sempre auditável — nunca só decrementar um contador sem registro).

**Pronto quando**: CRUD de peça com cálculo automático de preço de venda a partir de custo+margem, lançamento manual de entrada/saída de estoque, saldo sempre reconciliável pela soma de `movimentacao_estoque`.

**EXECUTADA — 2026-08-17.** `margemValor` é basis points quando `margemTipo = "percentual"` (2550 = 25,50%) ou centavos quando `"fixo"` — evita ponto flutuante. `precoVendaCentavos` é coluna normal (não gerada pelo Postgres), recalculada em `create-peca.ts`/`update-peca.ts` via `calcularPrecoVenda()` (`src/domain/pecas/lib/preco-venda.ts`, único ponto de cálculo, reaproveitado no preview ao vivo do formulário) — nunca aceito do client. Sem coluna de saldo em `peca`: `saldoEstoqueExpr` (`estoque-saldo.ts`) soma `movimentacao_estoque` via `SUM(CASE WHEN tipo='entrada' ...)` em SQL cru, usado tanto em `list-pecas.ts` quanto `get-peca.ts`. Tela de edição da peça já tem o form de lançamento de movimentação embutido (não é rota separada). `tsc`/`build`/testes limpos.

---

## Fase 6 — Equipe (funcionários)

Objetivo: cadastro de funcionário da oficina, ligado a uma role RBAC (Fase 1).

Campos confirmados: nome, cargo (role), salário fixo e/ou valor por hora, contador de serviços executados (agregado, calculado a partir de OS onde ele é o mecânico responsável — não é campo editável direto).

**Passos**: renomear/reescrever `src/domain/members/` → `src/domain/equipe/` (rota `gerenciar-equipe` já existe como pasta, reaproveitar). Tabela `funcionario` vinculada a `user` (conta de login) 1:1, com `roleId`, `salarioFixoCentavos`, `valorHoraCentavos` (nullable, oficina escolhe modelo). Contador de serviços é uma query agregada sobre `ordem_servico.mecanicoResponsavelId`, não coluna própria.

**Pronto quando**: CRUD de funcionário, vínculo com conta de login e role, tela de detalhe mostra quantidade de OS concluídas (mesmo que ainda vazio, sem OS existir até a Fase 7).

**EXECUTADA — 2026-08-17. Desvio grande em relação ao texto acima**: não existiu "renomear `members` → `equipe`" porque, investigando, `src/domain/members/` e `src/domain/seats/` eram DOIS domínios de conta que já existiam desde o abyo-platform e nunca foram unificados — `members` (self-registro de reseller MLM, `accountType = "member"`, tela `/gerenciar-usuarios`) e `seats` (convite de staff interno, `accountType = "seat"`, tela `/gerenciar-equipe`). A Fase 0/2 já tinha matado todo jeito de criar uma conta `"member"` (autocadastro público removido) — então `listMembers` (filtra `accountType = "member"`) ficou **estruturalmente impossível de retornar linha nenhuma**, pra sempre. `/gerenciar-usuarios` já nascia morto, só ninguém tinha notado ainda.

Ação tomada: apagado `src/domain/members/` inteiro e a rota `gerenciar-usuarios` (2 arquivos) — zero consumidor fora deles. Recurso `usuarios` tirado de `statements` (`permissions.ts`) junto, mesma lógica: nenhum papel usava. Nav lateral perdeu a entrada "Usuários"; dock mobile trocou "Usuários" por "Equipe" (apontava pra rota que acabou de sumir).

O que sobrou de fato pra Fase 6 (equipe/funcionário) virou uma extensão do `seats` já existente, não um domínio novo do zero:
- Tabela `funcionario` (`schema/equipe.ts`) 1:1 com `user` via `userId` único — `salarioFixoCentavos`/`valorHoraCentavos` nullable. `roleId` não duplicado aqui, já mora em `user.roleId` desde a Fase 1 (seats).
- `accept-invitation.ts` (seats) ganhou um insert em `funcionario` logo depois de criar a conta — nasce com salário nulo, RH preenche depois. Isso significa **todo seat é um funcionário por definição**, sem cadastro separado.
- `list-seats.ts` ganhou `leftJoin` com `funcionario`, devolvendo `salarioFixoCentavos`/`valorHoraCentavos` junto do resto do roster — evitou duplicar a query em `domain/equipe`.
- `src/domain/equipe/` novo, mas enxuto: só schema+server+hook de **atualizar remuneração** (`updateRemuneracao`, gate `equipe:manage_salario`) + `RemuneracaoDialog` (dialog de edição por linha). Convite/listagem/desativação continuam em `seats`, não duplicados.
- `/gerenciar-equipe` (tela já existente) ganhou 2 colunas na tabela: "Remuneração" (com o dialog) e "Serviços" (fixo em `0` por enquanto, com comentário apontando que vira agregado sobre `ordem_servico.mecanicoResponsavelId` na Fase 7 — decidi não criar uma rota de detalhe só pra mostrar um zero estático).
- Seed da role RH ganhou `seats: ["read"]` além de `equipe:*` — sem isso RH não conseguia nem ver a lista de gente pra editar salário (`seats:read` gateia tanto o nav item quanto `listSeats`). `seats:manage` (convidar/desativar) continua exclusivo de Owner/Técnico.

`tsc`/`build` limpos. Testes: 19 passed (caiu de 29 porque apagou o teste do schema de `members` junto — esperado, não é regressão). **Lição confirmada de novo**: a mesma categoria de achado da Fase 2 (`core/license`/`/register`) — sempre valeu a pena, ao tocar num domínio pra estender, checar se algum vizinho ficou estruturalmente morto por uma decisão de fase anterior, não só se compila.

---

## Fase 7 — Ordens de Serviço (núcleo do produto)

Objetivo: entidade central. Depende de Clientes, Veículos, Peças, Serviços (catálogo) e Equipe — só começar depois das Fases 2 a 6 prontas.

**Cliente final não tem acesso à plataforma** — nenhum login, nenhum portal público. Todo contato com ele é unidirecional via WhatsApp (mensagem enviada pela Fase 9/10); ele responde por WhatsApp mesmo (aprovação/recusa tratada pelo atendente/mecânico dentro do sistema, não por um formulário público). Isso já era a direção do briefing (removemos `preenchimento-publico`), só ficando explícito aqui pra não nascer nenhuma rota pública de cliente por engano.

**Fluxo de diagnóstico e orçamento** (confirmado pelo usuário):
1. Veículo dá entrada, OS é criada em estágio inicial (Recebido).
2. Mecânico responsável escreve o diagnóstico em texto livre: o que aconteceu, quais peças/itens deram problema, o que precisa ser substituído.
3. A partir daí, mecânico monta o orçamento selecionando peças **de uma tabela** (mesmo padrão `DataTable` já usado no projeto) — a tabela mostra o **preço de venda já com a margem aplicada** (Fase 5), nunca o custo. Soma de peças selecionadas + itens de serviço do catálogo (Fase 2) forma o valor total automaticamente.
4. Ao salvar, a OS fica pronta e o orçamento gerado vira a base da mensagem de pré-aprovação (campo abaixo).

Campos principais:
- `clienteId`, `veiculoId` (FK)
- `mecanicoResponsavelId` (FK pra `funcionario`)
- **diagnóstico** (texto livre do mecânico: o que aconteceu, peças/itens com problema, o que precisa trocar)
- **descrição de pré-aprovação** (campo confirmado pelo usuário, pode ser derivado do diagnóstico + itens selecionados, ou editável à parte): resumo do problema relatado, itens de serviço/o que precisa ser feito, custos (peças + mão de obra) — sempre com preço de peça já ajustado pela margem. É o texto-base da mensagem de WhatsApp disparada no estágio de aprovação (Fase 10 consome esse campo).
- itens de serviço (N, referenciando catálogo da Fase 2, com preço podendo ser sobrescrito por OS)
- peças usadas (N, referenciando `peca`, preço de venda travado no momento da seleção — não recalcula se a margem mudar depois —, baixa automática de estoque ao confirmar)
- status/estágio do funil (referência à Fase 8 — lista de estágios configurável, mas OS precisa de status desde já; começar com enum fixo e migrar pra configurável na Fase 8 se necessário, ou já nascer com FK pra tabela de estágio se a Fase 8 andar junto)
- valor total, prazo estimado
- timeline/histórico de eventos (mudança de status, quem mudou, quando — tabela de log separada, `ordem_servico_evento`)

**Exportação PDF/imagem**: OS precisa gerar um documento pra impressão (PDF ou imagem), com dados do cliente/veículo, diagnóstico, itens de serviço e peças com valores (já com margem aplicada), total. Avaliar na implementação: geração no client (`@react-pdf/renderer` ou `html-to-image`/`canvas` a partir de um template HTML) vs. server-side (Worker tem restrição de runtime Node — checar se a lib escolhida roda em `nodejs_compat` antes de comprometer, mesmo cuidado já documentado pra `crypto`/webpush no `CLAUDE.md`).

**Passos**: domínio `src/domain/ordens-servico/` substituindo `solicitacoes` (reaproveitar só o padrão de tabela/detail, fluxo é diferente — sem pagamento PIX pelo member). Rotas `ordens-servico` (visão geral) e talvez `gerenciar-ordens-servico` se mecânico e admin tiverem visões diferentes — avaliar se dá pra ser a mesma rota com permissão condicionando ações visíveis.

**Pronto quando**: criar OS completa (cliente+veículo+diagnóstico+itens+peças com preço ajustado+descrição de aprovação), baixa de estoque funcionando, timeline registrando mudança de status, cálculo de valor total correto, exportação PDF/imagem funcionando e imprimível.

**EXECUTADA — 2026-08-17.** Desvios:

- **Estágio nasceu com FK pra `estagio_funil`, não enum** — a própria fase permitia ("já nascer com FK se a Fase 8 andar junto"), e como precisava de *algum* estágio inicial pra criar a primeira OS, criei `schema/crm.ts` (tabela `estagio_funil`: nome/ordem/cor) e `seedDefaultEstagios()` (6 estágios padrão: Recebido, Diagnóstico, Aguardando aprovação, Em execução, Pronto, Entregue) chamado no wizard `/setup` junto de `seedDefaultRoles()`. Isso adianta boa parte do schema da Fase 8 — o que sobra pra ela é só a tela kanban (arrastar card) e a tela de configurar estágios (CRUD de nome/ordem/cor), a mudança de estágio em si (`updateEstagio`) já existe e já grava evento na timeline.
- **Preço de peça nunca confia no client**: `createOrdemServico` recebe só `pecaId`+`quantidade` do formulário — o preço "travado" (`precoUnitarioCentavos`) é sempre relido de `peca.precoVendaCentavos` no servidor no momento da criação, nunca aceito como número solto do client (mesma disciplina de `calcularPrecoVenda` da Fase 5, e por ser dinheiro/estoque segui a recomendação do `CLAUDE.md` de rodar `dbTransactional.transaction()` de verdade em vez do driver HTTP).
- **Criação é transacional de ponta a ponta** (`dbTransactional`, driver WebSocket): insere a OS, os itens de serviço, os itens de peça, a baixa de estoque (`movimentacao_estoque` tipo `saida`) e o evento de timeline "criada" — tudo ou nada. Baixa de estoque é automática e inevitável ao adicionar uma peça, não um passo separado.
- **Edição pós-criação é limitada de propósito**: só `diagnostico`/`descricaoAprovacao`/`mecanicoResponsavelId`/`prazoEstimado` são editáveis depois (`updateDetalhes`). Itens de serviço/peça ficam travados — mexer neles depois exigiria reconciliar a baixa de estoque já feita (estornar e rebaixar), fora do escopo desta fase; se precisar mudar o orçamento, hoje é criar itens numa lógica de "aditivo" futura, não editar os existentes.
- **Exportação usa impressão nativa do navegador, não uma lib de PDF**: rota dedicada `$ordemServicoId/imprimir` sem chrome do dashboard (sidebar/header/dock escondidos via `print:hidden` no layout, adicionado em `(dashboard)/route.tsx`), dispara `window.print()` sozinha — "Salvar como PDF" fica a cargo do navegador. Decisão deliberada: evita reintroduzir `jspdf`/`pdf-lib`/`pdfjs-dist` (removidos como órfãos na Fase 2) e o problema de runtime Node no Worker que o próprio plano já avisava pra evitar.
- **Setup wizard (`create-owner.ts`) tinha o mesmo buraco que o convite de equipe já tinha antes de eu notar na Fase 6**: não passava `username` pro `signUpEmail` nem criava a linha em `funcionario`. Corrigido junto (schema+rota `/setup` ganharam campo `username`; Owner agora também tem `funcionario` com salário nulo, mesma regra "todo seat é funcionário").
- `mecanicoResponsavelId` referencia `funcionario.id` (não `user.id` direto) — column `onDelete` não foi setado nela de propósito (sem `restrict`/`cascade`), decisão consciente de deixar `null` permitido e não travar a FK; revisar quando existir fluxo de desligar funcionário.

`tsc`/`build`/`biome check` limpos. Testes: 19 passed (mesma suíte da Fase 6, nada quebrou).

---

## Fase 8 — CRM / funil (kanban)

Objetivo: pipeline visual de estágios, OS se move entre eles.

Estágios sugeridos (configurável por instalação, não hardcoded): Recebido → Diagnóstico → Aguardando aprovação → Em execução → Pronto → Entregue.

**Passos**: domínio `src/domain/crm/`, tabela `estagio_funil` (nome, ordem, cor) por instalação — permite oficina customizar nomes/ordem. Tela kanban com `@dnd-kit` (já é dependência, evita puxar `@xyflow/react` só pra isso). OS ganha FK pra `estagio_funil` em vez de enum fixo (retroaplicar na Fase 7 se ela tiver nascido com enum).

**Pronto quando**: kanban arrasta OS entre estágios, ordem/nome de estágio configurável pela oficina, mudança de estágio grava evento na timeline da OS (reaproveita `ordem_servico_evento` da Fase 7).

**EXECUTADA — 2026-08-17.** Schema (`estagio_funil`) já tinha nascido na Fase 7, então esta fase foi só a UI: `KanbanBoard` (dnd-kit `useDraggable`/`useDroppable` cru, não `useSortable` — não precisa de ordem dentro da coluna, só de qual coluna o card está) + `EstagiosManager` (CRUD de estágio num dialog, reordenar por botões ↑/↓ em vez de drag — mais simples de implementar certo do que outro DndContext aninhado, e a lista de estágios é curta o bastante pra não doer). Rota `/gerenciar-crm`, nav "CRM" com o mesmo gate de permissão da lista de OS (`ordens_servico:read` — ver ou arrastar é a mesma permissão; só configurar nome/cor/ordem dos estágios exige `crm:manage`, que só Owner/Técnico têm por padrão). `deleteEstagio` bloqueia a exclusão se alguma OS ainda estiver naquele estágio (conta antes de apagar, erro explícito em vez de deixar a FK reclamar). `tsc`/`build`/testes limpos.

---

## Fase 9 — WhatsApp (client plugável)

Objetivo: reaproveitar o padrão arquitetural de `gateways`/`integracoes` de pagamento (decisão confirmada: ambos os providers, contratante escolhe).

- Abstração `WhatsAppClient` (`src/domain/whatsapp/lib/types.ts`): `sendTemplateMessage`, `sendFreeformMessage`, `testConnection`.
- Duas implementações: `meta-cloud-client.ts` (oficial, exige template pré-aprovado, custo por conversa) e `evolution-client.ts` ou `zapi-client.ts` (não-oficial, sem exigência de template).
- Tabela `whatsapp_gateway_config` (mesmo desenho de `payment_gateway_config`): credenciais cifradas AES-256-GCM via `crypto.subtle` (`shared/lib/gateway-credentials.ts` é reaproveitável quase 1:1, só trocar o nome), um único ativo por vez (índice único parcial), teste de conexão obrigatório antes de ativar.
- Tela `/integracoes` recriada (`src/routes/(dashboard)/(admin)/integracoes/`), catálogo em código (`src/domain/integracoes/lib/catalog.ts`) com os 2 providers de WhatsApp como cards — **UI precisa deixar explícito o risco de cada opção** (não-oficial: risco de banimento de número; oficial: custo e necessidade de template aprovado), conforme pedido do usuário.
- Resolução em runtime via `get-active-whatsapp-client.ts`, igual ao padrão de gateway de pagamento.

**Pronto quando**: contratante consegue configurar e ativar qualquer um dos 2 providers pela UI, teste de conexão funcionando pros 2, envio de mensagem de teste indo pro número configurado.

**EXECUTADA — 2026-08-17.** Schema/crypto reaproveitados quase 1:1 como o plano previa: `payment_gateway_config` (schema/gateways.ts, já 100% morto desde a Fase 0 — zero consumidor, confirmado antes de apagar) virou `whatsapp_gateway_config` (schema/whatsapp.ts), mesmo índice único parcial `WHERE active = true`, mesmo `shared/lib/gateway-credentials.ts` sem alterar uma linha (só voltou a ter consumidor). `GATEWAY_CREDENTIALS_KEY` (removida do `env.ts` na Fase 0 junto do domínio de pagamento) foi restaurada — mesma variável, novo propósito.

- `meta-cloud-client.ts` chama a Graph API de verdade (`POST /{phoneNumberId}/messages`, `GET /{phoneNumberId}?fields=...` pro teste de conexão). `evolution-client.ts` idem contra os endpoints comuns da Evolution API v2 (`/message/sendText/:instance`, `/instance/connectionState/:instance`) — nenhum dos dois foi testado contra uma conta/instância real (não tenho credencial pra isso), só contra a doc pública de cada API. **Marcar como ponto de atenção pra validar num ambiente real antes de ir pra produção.**
- `sendTemplateMessage` da Evolution não é de verdade um template (a API não tem esse conceito, é não-oficial) — o client faz um replace ingênuo de `{{variavel}}` no texto e manda como mensagem de texto solta. Funciona pro caso de uso da Fase 10, mas é uma simplificação deliberada, não um comportamento espelhado 1:1 do Meta Cloud.
- Fluxo de ativação: salvar credenciais reseta `lastTestOk` pra `false` sempre (credencial trocada precisa ser testada nova antes de poder ativar) — `activateWhatsAppConfig` recusa ativar sem teste OK recente, e a troca de provider ativo é transacional (`dbTransactional`, desativa todos e ativa um só, mesmo padrão de `activate-config` do pagamento original).
- `/integracoes` ficou exatamente como pedido: catálogo em código com card por provider, aviso de risco visível (banimento de número pra não-oficial, custo+aprovação de template pra oficial) antes mesmo de abrir o formulário de credenciais.

`tsc`/`build`/`biome check` limpos. Testes: 19 passed (sem teste novo pra esta fase — nenhuma lógica pura isolada o suficiente pra valer um teste unitário sem mockar `fetch`/banco; ficou coberto por `tsc` + inspeção manual do fluxo).

---

## Fase 10 — Automações

Objetivo: motor de gatilho simples, dois tipos de disparo.

1. **Gatilho por mudança de estágio**: ao OS entrar num `estagio_funil` com automação configurada, dispara `sendTemplateMessage`/`sendFreeformMessage` usando o `WhatsAppClient` ativo. Estágio "Aguardando aprovação" usa o campo de descrição estruturada da OS (Fase 7) como corpo da mensagem.
2. **Gatilho por data (aniversário)**: reaproveita `crons` existente — job diário que busca clientes com `dataNascimento` (mês/dia) batendo com hoje, dispara mensagem de "feliz aniversário".

**Passos**: domínio `src/domain/automacoes/`, tabela `automacao` (tipo: `estagio` | `data_nascimento`, condição, template de mensagem), cron job novo em `src/domain/crons/` reaproveitando o mecanismo de agendamento já existente (lembretes de tempo parado num estágio também cabem aqui, mesma mecânica).

**Pronto quando**: automação de estágio dispara mensagem real ao mover OS no kanban (Fase 8), automação de aniversário dispara no cron diário, ambas configuráveis pela UI (ligar/desligar, editar template).

**EXECUTADA — 2026-08-17.** `automacao.tipo` ficou `"estagio" | "aniversario"` (não `"data_nascimento"` como o texto original sugeria — mais curto, mesmo significado). Só esses dois tipos por enquanto — "lembrete de tempo parado num estágio" (mencionado como ideia futura na Fase 8) não foi implementado, fica pra quando alguém pedir de verdade.

- **Gatilho de estágio é síncrono e best-effort**: `dispatch-estagio-automacao.ts` é chamado dentro de `update-estagio.ts` (ordens-servico) logo depois de gravar o evento de mudança de estágio — dependência cross-domain de `ordens-servico` → `automacoes` → `whatsapp`, aceitável (mesma direção de dependência que a Fase 10 já esperava: "automações consome WhatsAppClient"). **Nunca lança** — falha de automação (sem provider ativo, sem telefone cadastrado, erro de rede) vira uma linha na timeline da OS (`tipo: "automacao"`) em vez de derrubar a troca de estágio em si, que é a ação que a pessoa realmente pediu.
- Placeholders no template são um replace ingênuo de string (`{{cliente}}`, `{{veiculo}}`, `{{placa}}`, `{{descricaoAprovacao}}`, `{{valorTotal}}` pro gatilho de estágio; só `{{cliente}}` pro de aniversário) — sem engine de template de verdade, minimalismo deliberado.
- Cron de aniversário usa `extract(month/day from data_nascimento) = extract(... from current_date)` em SQL cru (comparar só mês/dia, ignorando o ano) — sem automação "aniversario" ativa configurada, o cron não faz nenhuma query de cliente sequer (`return` adiantado), não só não envia.
- `run-daily-crons.ts` finalmente ganhou o primeiro job de verdade desde que a Fase 0 zerou a lista.

`tsc`/`build`/`biome check` limpos. Sem teste novo pra esta fase (mesma razão da Fase 9 — lógica depende de client WhatsApp ativo/banco, não vale mockar pra um teste unitário isolado agora).

---

## Fase 11 — Documentação final

Objetivo: fechar o ciclo de documentação, já que `CLAUDE.md` hoje ainda descreve o domínio antigo (aviso no topo do arquivo).

**Passos**:
1. Reescrever `CLAUDE.md` do zero pro domínio novo — manter as seções que continuam válidas (stack, disciplina de verificação, padrões de UI, migrations/drizzle-kit, RBAC/KV) e substituir as seções de domínio de negócio pelas entidades novas (OS, Cliente, Veículo, Peças/Estoque, CRM, Automações, WhatsApp).
2. Apagar o aviso do topo do `CLAUDE.md` e o `BRIEFING.md` pode ser arquivado ou deletado (cumpriu o papel de documento de decisão).
3. Atualizar `README.md` se ainda tiver conteúdo do domínio antigo além do título.

**Pronto quando**: `CLAUDE.md` reflete 100% o domínio novo, sem menção a recuperação de crédito/PWA/rede multinível.

**EXECUTADA — 2026-08-17.** `CLAUDE.md` reescrito do zero — aviso do topo removido, seção "Gateways de pagamento" virou "WhatsApp plugável", "Domínios de negócio" lista as entidades novas, RBAC atualizado pras 6 roles/recursos atuais (sem `usuarios`), seção nova documentando o fluxo de OS (transação, preço travado, edição limitada, impressão) e automações. Referência ao plano trocada de `na-raiz-desse-projeto-fancy-petal.md` (nome antigo, do abyo-platform) pra `garagem-saas-implementacao.md` (este arquivo). `README.md` perdeu o secret `LICENSE_KEY` (licenciamento removido na Fase 2) e a descrição de `GATEWAY_CREDENTIALS_KEY` foi atualizada pra WhatsApp. `BRIEFING.md`/`RESUMO-SESSAO.md` deixados no lugar (não deletados) — são untracked, apagar é irreversível sem rede de segurança do git; decisão de apagar fica pro usuário.

`tsc`/`build`/testes limpos (mesma suíte da Fase 6 em diante — documentação não toca código).

---

## Projeto concluído

Todas as 12 fases (0 a 11) do plano foram executadas em 2026-08-17. O domínio mudou por completo de "revenda de recuperação de crédito" (abyo-platform) pra "gestão de oficina mecânica" (Garagem SaaS): OS como entidade central, clientes/veículos/peças com estoque, equipe com remuneração, CRM em funil, automação de WhatsApp por estágio e aniversário, dois providers de WhatsApp plugáveis.

**Pendências conhecidas, não bloqueantes**, pra quem pegar o projeto daqui:
- `meta-cloud-client.ts`/`evolution-client.ts` nunca foram testados contra conta/instância real (Fase 9) — validar antes de produção.
- Sem edição de itens de OS depois de criada (Fase 7) — fluxo de "aditivo" fica pra quem precisar de verdade.
- Nada foi commitado em nenhum momento desta sessão — todo o trabalho está no working tree, revisão e commit ficam a critério do usuário.

## Pós-conclusão — migration real + conta técnica (2026-08-17, mesma sessão)

Pedido do usuário depois do "projeto concluído": gerar e aplicar a migration de verdade contra o Neon de `.env.local` (que tinha `DATABASE_URL` real, banco vazio — confirmado antes de mexer) e semear uma conta com a role Técnico pra `endriwmsi@gmail.com`.

- **Limpeza de schema de última hora**: gerar a migration expôs ~16 tabelas/colunas que sobreviveram a todas as 12 fases sem ninguém notar porque nada dava erro de compilação — schema Drizzle não é "morto" do jeito que um import quebrado é, `tsc` não acusa tabela sem consumidor. Rodada uma verificação explícita de `schema.<nome>` por tabela antes de gerar a migration de vez; removido tudo sem nenhuma referência fora do próprio arquivo de definição (detalhe completo na seção "Migrations" do `CLAUDE.md`, atualizada). `notification` foi a única exceção — sobrevivia por causa de `domain/notificacoes/` (sino de notificação), então virou `schema/notificacoes.ts` própria em vez de ser apagada com o resto de `rede.ts`.
- **`user.referralCode` era `notNull().unique()`** — não dava só pra apagar a coluna do schema sem tocar em `core/auth/config.ts` (`additionalFields.referralCode` com `defaultValue: () => generateReferralCode()`) e `core/auth/referral-code.ts` (gerador + teste). Todos removidos juntos.
- **`instance_settings.trialDurationDays`** tinha uma tela inteira (`InstanceSettingsCard`, aba "Instalação" de `/configuracoes`) só pra ele — conceito de trial não existe mais (sem autocadastro, sem plano). Removida a tela e a coluna; a aba "Instalação" simplesmente não aparece mais até alguém construir configuração de verdade (nome/logo/cor da instalação, campos que sobreviveram e continuam fazendo sentido).
- **Seed rodou direto no banco**, sem passar por `auth.api.signUpEmail` — esse endpoint dispara e-mail de verificação OTP via Resend (`sendVerificationOnSignUp: true`), e `RESEND_API_KEY` está vazio em `.env.local`. Inserção direta em `user`+`account` usando `hashPassword` de `better-auth/crypto` (mesma função que o Better Auth usa por baixo, então o hash é 100% compatível com login normal depois) — `emailVerified: true` já direto no insert, sem precisar confirmar nada.
- Script rodou como descartável (`scripts/tmp-seed-tecnico.ts`, apagado depois — só o arquivo, os dados ficaram). Também semeou as 6 roles padrão e os 6 estágios padrão (nenhum dos dois existia ainda, banco era virgem — nem `/setup` tinha rodado).
- Conta final: `endriwmsi@gmail.com` / usuário `endriwmsi` / role Técnico (acesso irrestrito) / `accountType: seat` / `approved: true` / `funcionario` criado (salário nulo). **Senha gerada foi mostrada uma única vez no output do script e não foi salva em lugar nenhum** — se perdida, só resetar via `/forgot-password` (exige `RESEND_API_KEY` configurado pra funcionar) ou gerar outra via script direto no banco.
- `/setup` continua disponível (não existe nenhum usuário com `isOwner: true` ainda) — a conta técnica não substitui o wizard de criação do Owner real da instalação.

`tsc`/`build`/testes limpos depois da limpeza de schema (testes: 19 passed, 2 arquivos — a suíte que falhava por `DATABASE_URL` ausente sumiu junto com `referral-code.test.ts`, que também virou código morto).

---

## Notas gerais de execução

- Cada fase termina com a disciplina de verificação padrão do `CLAUDE.md`: `tsc --noEmit`, `biome check --write`, `pnpm build`, e script descartável `tsx` contra o Neon real pra lógica de servidor sensível (nenhuma fase nova mexe em dinheiro de verdade — pagamento fica fora do sistema — mas baixa de estoque e cálculo de valor de OS merecem o mesmo cuidado).
- Migrations: nunca adicionar coluna nova e remover coluna antiga na mesma tabela no mesmo `db:generate` (trava em ambiente não-TTY) — separar em dois ciclos, como já documentado.
- Fases 2 a 6 são paralelizáveis entre si em tese (não têm dependência forte umas nas outras), mas Fase 7 (OS) precisa de todas as 5 prontas.
- Fase 8 (CRM) pode andar em paralelo com Fase 9 (WhatsApp) — nenhuma depende da outra, só a Fase 10 (Automações) depende das duas.
