# Resumo da sessão — retomar aqui

Contexto pra colar numa conversa nova (Claude Code aberto na pasta `garagem-saas`).

## Pedido original

Clonar `abyo-platform` (plataforma de revenda de recuperação de crédito) pra criar um SaaS de gestão pra oficinas mecânicas. Cada oficina contratante = instalação própria (domínio + worker Cloudflare separado), mesmo modelo single-tenant do abyo-platform.

Núcleo do produto novo: Ordem de Serviço + Cliente + Veículo + Peças/Estoque + CRM em funil, com automação de notificação por WhatsApp por estágio (entrada do veículo, diagnóstico, orçamento, pronto).

Remover: PWA inteiro (service worker, push nativo, onboarding de instalar app) — pedido explícito.

## O que já foi feito

1. **Clone físico**: `abyo-platform` → `garagem-saas` (robocopy, excluindo `node_modules`, `.git`, `.wrangler`, `dist`). Git próprio inicializado nessa pasta, commit inicial `56c8e89` ("Clone inicial a partir do abyo-platform").
2. **Renomeação de identificadores**: `package.json` (`name`), `.cta.json` (`projectName`), `wrangler.jsonc`/`wrangler.preview.jsonc` (`name` do worker, `BETTER_AUTH_URL`, `routes.pattern` → placeholders `CHANGE-ME.garagem-saas.example`, `kv_namespaces[0].id` → placeholder, **não** reusar o KV do abyo). Título do `README.md`/`CLAUDE.md` ajustado (mas corpo do `CLAUDE.md` ainda é o do domínio antigo, com aviso no topo).
3. **Achado crítico corrigido**: `.env.local` clonado tinha credenciais reais de produção do abyo (Neon DB, Resend API key, S3 keys, license key). Zerado — ficou só a estrutura de variáveis com comentários indicando o que provavelmente some.
4. **`BRIEFING.md`** criado na raiz do `garagem-saas` — documento principal de decisão, contém:
   - Tabela domínio a domínio do abyo-platform (`src/domain/*`) com decisão manter/remover/substituir e motivo
   - Lista específica do que remover do PWA (serwist, webpush, VAPID, manifest, onboarding)
   - Lista dos domínios novos a criar: `clientes`, `veiculos`, `ordens-servico`, `pecas`+`estoque`, `crm` (funil), `automacoes`, `whatsapp` (client plugável, reaproveitando o padrão arquitetural do `gateways` de pagamento do abyo — troca `PaymentGatewayClient` por `WhatsAppClient`)
   - **5 perguntas em aberto**, ainda sem resposta do usuário:
     1. Provider de WhatsApp: Meta Cloud API oficial vs. Evolution API/Z-API não-oficial?
     2. Mantém mecanismo de `LICENSE_KEY`/plano/seat por instalação ou remove?
     3. Oficina cobra o cliente final pela plataforma (PIX/cartão) ou fica fora do sistema?
     4. Catálogo de serviço precisa de form builder dinâmico (herdado) ou um catálogo simples resolve?
     5. Quais papéis reais existem numa oficina (dono/atendente/mecânico) pra desenhar o RBAC novo?

## O que falta (próximo passo combinado)

**Plano de implementação por fases** — ainda não escrito. Deve cobrir: ordem de remoção das pastas antigas (`src/domain/acoes`, `assinaturas`, `associacoes`, `aulas`, `comissoes`, `consulta-publica`, `cupons`, `fichas`, `onboarding`, `push`, `preenchimento-publico`, `rede`, `saques`, e a parte de pagamento de `gateways`/`integracoes`), ordem de criação dos domínios novos, migrations do Drizzle, ajuste do `statements` de RBAC (`src/core/auth/permissions.ts`), remoção do PWA (`vite.sw.config.ts`, `serwist`, `@block65/webcrypto-web-push`), e reescrita do `CLAUDE.md` pro domínio novo.

Antes de escrever esse plano, ideal responder (ou decidir) as 5 perguntas em aberto do `BRIEFING.md` — a resposta da pergunta 1 (WhatsApp) e da pergunta 4 (form builder) mudam bastante o desenho técnico.

## Como retomar

Abrir Claude Code na pasta `garagem-saas`, mencionar este arquivo (`RESUMO-SESSAO.md`) e o `BRIEFING.md`. Peça pra seguir com o plano de implementação, respondendo antes as perguntas em aberto (ou pedindo pra eu recomendar uma resposta pra cada).
