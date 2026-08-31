# Briefing — Garagem SaaS

Clonado de `abyo-platform` (commit inicial `56c8e89`). Mesma stack e arquitetura, domínio de negócio novo. Este documento é a base pro plano de implementação (próximo passo, separado).

## O que é

SaaS de gestão para oficinas mecânicas. Cada oficina contratante tem instalação própria (banco, worker, domínio) — igual ao modelo do abyo-platform, que já é single-tenant por instalação. Nenhuma mudança arquitetural necessária aqui, só replicar o padrão de deploy por cliente.

Núcleo do produto: Ordem de Serviço (OS) como entidade central, ligada a Cliente + Veículo, com automação de comunicação via WhatsApp guiada por estágio do funil (entrada → diagnóstico → aprovação orçamento → execução → pronto).

## Stack (herdada, sem mudança)

TanStack Start (Vite+Nitro) + TanStack Router + Drizzle/Neon Postgres + Cloudflare Workers + Workers KV + Better Auth + shadcn/ui + React Hook Form/Zod. Ver `CLAUDE.md` pra detalhe de cada peça.

## Domínios do abyo-platform — decisão por pasta

| Domínio atual (`src/domain/`) | Decisão | Motivo |
|---|---|---|
| `auth` | manter | conta/sessão, genérico |
| `roles` | manter | RBAC genérico, só trocar `statements` (recursos) pro domínio novo |
| `settings` | manter | config da instalação |
| `setup` | manter | wizard de 1ª instalação, adaptar seed |
| `dashboard` | manter, refazer conteúdo | KPIs viram: OS abertas, aguardando aprovação, atrasadas, faturamento do mês |
| `changelog` | manter | audit log genérico |
| `crons` | manter | mecanismo de job agendado — vai ser reusado pra lembretes/timeouts do funil |
| `members` | manter, renomear conceito | equipe da oficina (dono, mecânico, atendente) em vez de rede multinível |
| `seats`/licenciamento | avaliar depois | não é pedido explícito; decidir se mantém controle de plano/limite por instalação ou remove |
| `contato`, `feedback` | manter (baixa prioridade) | genérico, sem custo de manter |
| `acoes` | **remover** | campanha de baixa em órgão (SPC/Serasa/Boa Vista) — 100% específico de recuperação de crédito |
| `assinaturas` | **remover** | assinatura paga do member revendedor — sem equivalente pedido |
| `associacoes` | **remover** | entidade de parceiro da rede — sem equivalente |
| `aulas` | **remover** | conteúdo em vídeo — sem equivalente |
| `comissoes` | **remover** | comissão multinível de indicação — sem equivalente pedido |
| `consulta-publica` | **remover** | consulta pública de situação de crédito — sem equivalente |
| `cupons` | **remover** | cupom de desconto de indicação — sem equivalente |
| `fichas` | **remover** (mecanismo), reaproveitar padrão de tabela/CRUD | extração xlsx+zip é específica de órgão de crédito; cliente/veículo vira CRUD comum |
| `gateways` + `integracoes` (pagamento) | **remover** o pagamento PIX a clientes finais; **repor** `integracoes` como catálogo pra WhatsApp | não foi pedido cobrança do cliente final; reusar o *padrão* plugável (`PaymentGatewayClient` → `WhatsAppClient`) é o achado mais valioso a herdar daqui |
| `onboarding` | **remover** | fluxo de "instalar app" do PWA — pedido explícito de remoção |
| `push` | **remover** | push notification nativo do PWA (VAPID/webpush) — pedido explícito de remoção |
| `notificacoes` | manter conceito, trocar canal | sino de notificação in-app pode ficar; canal push vira WhatsApp |
| `planos`, `precos` | avaliar depois | são páginas de marketing do próprio abyo (venda do SaaS); só relevante se formos vender o Garagem SaaS com self-serve — não é o foco do MVP (gestão da oficina) |
| `preenchimento-publico` | **remover** | preenchimento/assinatura pública de documento de recuperação de crédito — sem equivalente |
| `rede` | **remover** | árvore de indicação multinível — sem equivalente |
| `saques` | **remover** | saque de saldo de comissão — sem equivalente |
| `servicos` | **substituir** | catálogo de serviço com form builder dinâmico (campos por serviço de recuperação) vira catálogo de serviço de oficina (troca de óleo, revisão, etc.) — mecanismo de form builder provavelmente super-dimensionado pro caso novo, avaliar simplificar |
| `solicitacoes` | **substituir por Ordem de Serviço** | é o CRUD mais próximo do que vai virar OS, mas o fluxo (member cria solicitação, paga PIX) não bate — reescrever do zero reaproveitando só o padrão de tabela/detail |

## PWA — remoção completa (pedido explícito)

- `vite.sw.config.ts`, dependência `serwist`, service worker e manifest
- `@block65/webcrypto-web-push`, tabelas de push subscription, `VAPID_*`
- domínio `push` inteiro e a parte de push de `notificacoes`
- fluxo `onboarding` de "adicionar à tela inicial"
- limpar `public/` de ícones/manifest específicos de PWA

## Domínios novos a criar

- **`clientes`** — CRUD cliente final da oficina (nome, telefone/WhatsApp, documento, endereço)
- **`veiculos`** — placa, modelo, ano, km, vinculado a 1 cliente (N veículos por cliente)
- **`ordens-servico`** (OS) — entidade central: cliente + veículo + descrição do problema relatado + itens de serviço + peças usadas + status (funil) + valor + prazo estimado + histórico de eventos/timeline
- **`historico-cliente`** — não precisa ser domínio próprio, é uma view: todas as OS de um cliente/veículo ao longo do tempo
- **`pecas` + `estoque`** — cadastro de peça (nome, código, preço custo/venda), saldo em estoque, baixa automática ao vincular peça numa OS, entrada manual de estoque
- **`crm`** (funil) — pipeline configurável de estágios (ex: Recebido → Diagnóstico → Aguardando aprovação → Em execução → Pronto → Entregue), OS se move entre estágios (kanban, reaproveita `@xyflow/react` já na dependência se fizer sentido, ou só `@dnd-kit` que já tem)
- **`automacoes`** — regra "ao entrar no estágio X, disparar mensagem de WhatsApp com template Y"; motor simples de gatilho por mudança de estágio, reaproveitando o `crons` existente pra lembretes por tempo parado num estágio
- **`whatsapp`** (substitui `gateways`/`integracoes` de pagamento) — client plugável (`WhatsAppClient`: `sendTemplateMessage`, `sendFreeformMessage`, `testConnection`) pensando em pelo menos 2 providers prováveis no mercado BR: API oficial Meta Cloud API (exige aprovação de template, mais caro) vs. Evolution API/Z-API (não-oficial, mais barato, mais comum entre oficinas pequenas) — **decisão de produto pendente**, ver seção abaixo

## Perguntas em aberto — RESPONDIDAS

1. **Provider de WhatsApp** — **ambos, plugável**. Reaproveita o padrão exato de `gateways`/`integracoes` de pagamento: tela `/integracoes` lista Meta Cloud API oficial e Evolution API/Z-API não-oficial como cards, contratante escolhe e configura credenciais de um dos dois (`whatsapp_gateway_config`, mesmo desenho de `payment_gateway_config`: cifrado, um ativo por vez via índice único parcial, teste de conexão antes de ativar). UI deve deixar claro o risco de cada opção (Z-API/Evolution: não-oficial, risco de banimento de número; Meta: exige template pré-aprovado, custo por conversa). Abstração `WhatsAppClient` (`sendTemplateMessage`, `sendFreeformMessage`, `testConnection`) com 2 implementações.
2. **Licenciamento/seats** — **remove**. Sem `LICENSE_KEY`, sem gate de plano/feature. Cada instalação sob medida pro contratante.
3. **Cobrança do cliente final** — **fora do sistema**. Oficina cobra por fora (maquininha/PIX manual). `gateways`/`integracoes` de pagamento morre de vez — só sobra o `PaymentGatewayClient` como referência de padrão arquitetural pro `WhatsAppClient` novo, não o código em si.
4. **Form builder de `servicos`** — catálogo simples resolve (nome, categoria, preço, tempo estimado). Form builder dinâmico não reaproveitado.
5. **Papéis/RBAC** — confirmado pelo usuário: **Mecânico, RH, Financeiro, Estoque** (+ Dono/Admin implícito) como roles, cada um só acessando as áreas com permissão — mesmo mecanismo de `role.permissions` (jsonb) + `requirePermission("recurso:acao")` do abyo-platform, só troca o `statements` novo. Detalhe de recursos por role fica pro plano de implementação.

## Decisões adicionais do usuário (rodada 2)

- **Equipe/funcionários** — domínio próprio (`equipe`, substitui conceito de `members`): cadastro de funcionário com cargo (role RBAC), salário e/ou valor por hora, contador de serviços executados (histórico ligado a OS onde ele é o mecânico responsável). Base pra futura folha/comissão por produtividade, não é só cadastro de usuário de login.
- **OS — campo de pré-aprovação do cliente**: toda OS precisa de um campo de descrição estruturado pra virar mensagem de WhatsApp de aprovação — resumo do problema relatado, o que precisa ser feito (itens de serviço), e os custos (peças + mão de obra). É o texto que dispara no estágio "Aguardando aprovação orçamento", cliente aprova/recusa por ali.
- **Cliente — cadastro completo**: nome, e-mail, telefone (WhatsApp), **data de nascimento** — campo novo vs. o que o abyo tinha, motivado por automação futura de "feliz aniversário" via WhatsApp (usa o mesmo motor de `automacoes`, gatilho por data em vez de gatilho por mudança de estágio).

## Próximo passo

Briefing validado com todas as perguntas respondidas. Plano de implementação por fases em `.claude/plans/garagem-saas-implementacao.md`.
