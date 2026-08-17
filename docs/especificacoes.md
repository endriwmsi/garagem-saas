# Especificação do Projeto

> Documento de especificação para o desenvolvimento do sistema do zero. Cobre visão de produto, modelo de distribuição, stack técnica, modelo de dados completo, permissões e integrações.

---

## 1. Visão geral

Plataforma de revenda de serviços de recuperação de crédito ("limpa nome") com rede de indicação multinível. Cada empresa contratante recebe **uma instalação própria da plataforma**, com banco de dados isolado — não é um SaaS multi-tenant onde várias empresas dividem o mesmo sistema.

### Atores

- **Owner**: dono da instalação. Único, criado na primeira execução, não pode ser removido nem rebaixado.
- **Seats**: membros da equipe da empresa contratante, com acesso à área administrativa. Cada seat tem uma role com permissões específicas (ver seção 6). O número de seats é limitado pelo plano contratado.
- **Members**: usuários/parceiros que se cadastram publicamente na plataforma, precisam de aprovação para operar, e revendem os serviços para a própria rede de indicados. O número de members é limitado pelo plano contratado.
- **Cliente final**: não possui login. Interage por links públicos (consulta de status de processo, preenchimento e assinatura pública de documentos).

### Módulos funcionais

- **Catálogo de serviços**: serviços configuráveis pelos seats — preço base, categoria, e um conjunto de campos personalizados (form builder) com sua ordem de exibição. Cada serviço liga ou desliga capacidades independentes: **link público** (o cliente final preenche seus próprios dados por um link) e **assinatura digital obrigatória** (o cliente final precisa assinar). Não existe "tipo" de serviço fixo — novas capacidades são adicionadas do mesmo jeito, como um novo interruptor.
- **Envios/Solicitações de serviço**: um member solicita um serviço para uma lista de clientes (nomes, documentos e respostas dos campos personalizados de cada um), paga via PIX (Asaas), e a equipe processa o andamento de cada cliente individualmente.
- **Campanhas (ações)**: agrupam envios e controlam o status de baixa por órgão de proteção ao crédito (SPC, Boa Vista, Serasa, Cenprot Nacional, Cenprot SP).
- **Preenchimento público e assinatura**: quando o serviço tem link público habilitado, cada cliente recebe um link para preencher seus dados e, se o serviço exigir, assinar digitalmente e anexar documentos.
- **Assinatura da plataforma**: cada member mantém um plano pago (cobrado via Asaas) para poder operar; a plataforma avisa antes do vencimento e bloqueia o acesso ao expirar.
- **Rede de indicação e comissões**: members se cadastram indicados por outros members (código de indicação); cada um define seu preço de revenda; quando um envio é pago, a comissão sobe a cadeia de indicação. Comissões só podem ser sacadas 7 dias após serem geradas.
- **Saldo e saques**: members acumulam saldo de comissões e solicitam saque, aprovado pela equipe.
- **Cupons de desconto**.
- **Comunicação**: avisos, changelog público, notificações in-app, formulário de feedback, e-mails automáticos de alerta de inatividade e de expiração de assinatura.
- **Páginas públicas**: consulta de status de processo por documento, preenchimento e assinatura pública de serviços, changelog, feedback, termos.
- **Dashboard** com métricas, diferenciado por tipo de conta.
- **Administração da instalação**: gestão de seats e suas roles, configurações de marca (nome, logo, cor), acompanhamento de uso frente aos limites do plano.

---

## 2. Stack técnica

| Camada                        | Tecnologia                                                                                                                                      |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework                     | **TanStack Start** (Vite + Nitro, SSR + streaming)                                                                                              |
| Hospedagem                    | **Cloudflare Workers** — build com o preset Cloudflare do Nitro, deploy via Wrangler                                                            |
| Roteamento                    | **TanStack Router** — file-based, type-safe, search params tipados (também guarda filtro/página/ordenação das tabelas, ver "Padrões de código") |
| Mutações/dados no servidor    | **Server Functions** (`createServerFn`) com middleware de autenticação/autorização                                                              |
| Estado de servidor no cliente | **TanStack Query v5**                                                                                                                           |
| Tabelas                       | **TanStack Table**                                                                                                                              |
| Drag-and-drop                 | **dnd-kit** (`@dnd-kit/core` + `/sortable`) — reordenação de serviços e de campos do form builder                                               |
| ORM / banco                   | **Drizzle ORM** sobre **PostgreSQL** (**Neon**, driver HTTP — ver seção 9)                                                                      |
| Autenticação                  | **Better Auth** (plugin `admin`, access control por statements, cookie cache de sessão)                                                         |
| UI                            | **shadcn/ui** + **Tailwind CSS v4** + Radix primitives                                                                                          |
| Formulários                   | **React Hook Form** + **Zod**                                                                                                                   |
| Lint/format                   | **Biome**                                                                                                                                       |
| Armazenamento de arquivos     | **S3** via **aws4fetch** (sem AWS SDK — pesado demais para o runtime de Worker), URL pré-assinada                                               |
| E-mail transacional           | **Resend**                                                                                                                                      |
| Pagamento                     | **Asaas** — único gateway do sistema (PIX avulso dos envios + assinaturas recorrentes dos members)                                              |
| Utilitários                   | jsPDF (geração de PDF), xlsx (planilhas), JSZip (exportação em lote)                                                                            |

IDs de todas as tabelas são **UUID v7** (`text`, gerado no client via `uuidv7()`). Toda tabela tem `createdAt`/`updatedAt` com `$onUpdate`. Enums usam `pgEnum` nativo do Postgres. Todo valor monetário é armazenado como **integer em centavos** (ex.: R$ 19,90 = `1990`), nunca `numeric`/`decimal` — a formatação para moeda acontece só na camada de UI, no momento de exibir.

### Estrutura de pastas

```
src/
├── routes/                        # TanStack Router (file-based, roteamento por diretório)
│   ├── __root.tsx                 # layout raiz da aplicação
│   ├── setup/
│   │   └── index.tsx              # /setup — wizard de primeira execução
│   ├── (auth)/                    # grupo sem segmento de URL, só organização + layout
│   │   ├── route.tsx              # layout do grupo (ex.: tela centralizada sem sidebar)
│   │   ├── login/
│   │   │   └── index.tsx          # /login
│   │   ├── register/
│   │   │   └── index.tsx          # /register
│   │   └── forgot-password/
│   │       └── index.tsx          # /forgot-password
│   ├── (dashboard)/
│   │   ├── route.tsx              # layout autenticado — beforeLoad valida sessão
│   │   ├── dashboard/
│   │   │   └── index.tsx          # /dashboard
│   │   └── (admin)/
│   │       ├── route.tsx          # layout da área de seats — beforeLoad valida accountType=seat
│   │       └── gerenciar-usuarios/
│   │           ├── index.tsx      # /gerenciar-usuarios
│   │           └── $userId.tsx    # /gerenciar-usuarios/:userId
│   ├── (public)/                  # consulta pública, ficha pública... sem exigir sessão
│   │   ├── consulta-publica/
│   │   │   └── index.tsx          # documento → status dos envios (ver 5.4)
│   │   └── sem-acesso/
│   │       └── index.tsx          # /sem-acesso?motivo=permissao|assinatura|licenca
│   └── api/                       # webhooks, cron, upload, download
├── domain/
│   └── [domain ex: auth]/
│       ├── components/
│       ├── hooks/                 # hooks de React Query
│       ├── server/                # server functions
│       ├── schemas/                # zod
│       ├── db/                    # queries Drizzle
│       └── index.ts               # API pública da feature
├── core/
│   ├── db/                        # conexão + schema/ (driver HTTP Neon)
│   ├── auth/                      # config do Better Auth, middleware, permissões
│   ├── license/                   # validação de licença e limites do plano
│   ├── cache/                     # cliente do Workers KV (role→permissions, último changelog)
│   └── providers/
└── shared/                        # componentes de UI, lib (s3, asaas, resend), hooks
```

### Convenções de rota (TanStack Router)

O TanStack Start ainda está em release candidate, então vale fixar a convenção de arquivos desde o início do projeto para não misturar padrões pelo caminho:

- **Grupo entre parênteses** `(grupo)` — organiza pastas de rota sem acrescentar segmento na URL. `(auth)` engloba login/register sem que `/auth` apareça na URL; `(dashboard)/(admin)` aninha o grupo administrativo dentro do autenticado, também sem adicionar segmento.
- **`route.tsx`** dentro de uma pasta de grupo é o layout daquele grupo — é onde entra o `beforeLoad` de guarda (sessão, permissão). Não existe `layout.tsx` como no Next.js.
- **`index.tsx`** dentro de uma subpasta é a página daquela rota: `login/index.tsx` → `/login`, `register/index.tsx` → `/register`.
- **Parâmetro dinâmico** usa o prefixo `$`, não colchetes: `$userId.tsx` → `/gerenciar-usuarios/:userId` (equivalente ao `[userId]` do Next.js).
- **Sem `"use client"`**: diferente do Next.js (App Router, server-first com RSC), no TanStack Start toda página/componente de rota é interativa por padrão — não existe fronteira client/server em nível de componente. Código que deve rodar só no servidor fica explícito em `domain/[x]/server/` (server functions, via `createServerFn`) ou no `loader`/`beforeLoad` da rota; o resto é código de cliente comum, sem diretiva nenhuma.
- **Página 404**: `notFoundComponent` definido no `__root.tsx` cobre qualquer URL que não bata com nenhuma rota (link quebrado, recurso apagado, digitação errada) — sem arquivo de rota próprio, é config do root.
- **Página de acesso negado** (`(public)/sem-acesso`): diferente da 404 — aqui a rota existe e o usuário está autenticado, só não tem direito de vê-la. Todo `beforeLoad` que bloqueia por falta de permissão, assinatura vencida ou limite/feature da licença redireciona para cá com um `motivo` (`permissao` | `assinatura` | `licenca`) na search string, para a página explicar o porquê e dar a ação certa (falar com o seat responsável, renovar assinatura, etc.) em vez de um redirect mudo para `/dashboard`.

### Padrões de código

**Server function** com middleware de autenticação e permissão, validação de entrada com Zod:

```ts
// src/domain/envios/server/create-envio.ts
export const createEnvio = createServerFn({ method: "POST" })
  .middleware([authMiddleware, requirePermission("envios:create")])
  .validator(createEnvioSchema)
  .handler(async ({ data, context }) => {
    // context.user, context.permissions disponíveis
  });
```

**Guard de rota** via `beforeLoad`, propagado pelo contexto do router. Falta de permissão, licença ou assinatura redireciona para `/sem-acesso` com o motivo — nunca um redirect mudo para `/dashboard`:

```ts
// src/routes/(dashboard)/route.tsx
export const Route = createFileRoute("/(dashboard)")({
  beforeLoad: async ({ context }) => {
    const session = await getSession();
    if (!session) throw redirect({ to: "/login" });
    return { session };
  },
});

// src/routes/(dashboard)/(admin)/route.tsx
export const Route = createFileRoute("/(dashboard)/(admin)")({
  beforeLoad: ({ context }) => {
    if (context.session.user.accountType !== "seat") {
      throw redirect({ to: "/sem-acesso", search: { motivo: "permissao" } });
    }
  },
});
```

Toda mutação é validada em três camadas: **rota** (`beforeLoad` bloqueia navegação), **server function** (middleware `requirePermission`, fonte da verdade) e **UI** (esconde ações que o usuário não pode executar).

**Mutações e cache do cliente**: toda mutação que muda algo visível na UI — nome, e-mail, avatar, status de um envio, saldo — invalida as queries do React Query afetadas ao concluir. Sem isso, a tela mostra o dado antigo até um refetch espontâneo, dando a impressão de que a alteração não funcionou:

```ts
// src/domain/users/hooks/use-update-profile.ts
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProfile, // server function
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["session"] });
      queryClient.invalidateQueries({ queryKey: ["user", userId] });
    },
  });
}
```

Quando o campo alterado também mora na sessão cacheada (nome, e-mail, role, `commissionsSuspended`...), a server function precisa revalidar o cookie de sessão do Better Auth na mesma operação — senão o React Query refaz a busca, mas o servidor ainda devolve o valor antigo do cookie cache (ver 9.2).

**Tabelas com estado na URL**: telas de listagem (`gerenciar-usuários`, `gerenciar-envios`, `transações`, `gerenciar-cupons`...) guardam filtro, página e ordenação como search params da própria rota — nunca em `useState` — assim o link é compartilhável, o botão voltar do navegador funciona, e recarregar a página não perde o filtro aplicado. A rota valida os search params com Zod (`validateSearch`); o componente lê e escreve via `Route.useSearch()` / `Route.useNavigate()`. A `queryKey` do React Query usa esses mesmos valores, então trocar um filtro na URL já invalida e refaz a busca sozinho — sem precisar de nenhuma biblioteca extra para isso:

```ts
// src/routes/(dashboard)/(admin)/gerenciar-usuarios/index.tsx
const searchSchema = z.object({
  page: z.number().catch(1),
  status: z.enum(["pending", "approved", "banned"]).catch("pending"),
  sort: z.string().catch("createdAt"),
});

export const Route = createFileRoute(
  "/(dashboard)/(admin)/gerenciar-usuarios/",
)({
  validateSearch: searchSchema,
});

function UsersTable() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const { data } = useQuery({
    queryKey: ["users", search],
    queryFn: () => getUsers(search),
  });

  const setFilter = (patch: Partial<typeof search>) =>
    navigate({ search: (prev) => ({ ...prev, ...patch }) });
}
```

---

## 3. Distribuição e licenciamento

Cada instalação é single-tenant: um deploy, um banco de dados, uma empresa. Não existe `tenantId` em nenhuma query — o isolamento é físico, por instalação.

O plano contratado (seats disponíveis, quantidade máxima de members, features habilitadas) é definido por uma **licença assinada** (JWT/JWS, chave privada só no emissor, chave pública embarcada no app), fornecida como variável de ambiente:

```jsonc
{
  "instanceId": "empresa-x",
  "plan": "pro",
  "maxSeats": 5,
  "maxUsers": 500,
  "features": ["fichas", "cupons"],
  "issuedAt": "2026-07-01",
  "expiresAt": "2027-07-01",
}
```

Regras:

- `core/license` decodifica, valida assinatura e expiração no boot, e expõe `license.maxSeats`, `license.maxUsers`, `license.hasFeature(f)`.
- Licença expirada entra em **período de graça** (ex.: 15 dias com banner de aviso); depois, mutações administrativas e novos cadastros são bloqueados — dados nunca são apagados.
- Tabela `license_state` registra a última validação e os avisos já exibidos, para telemetria local.

---

## 4. Seats, members e limites

### Seats (equipe da empresa)

- Não se cadastram pela tela pública: são **convidados por e-mail** por quem tem permissão `seats:manage` (Owner por padrão).
- Convite gera um registro em `seat_invitation` com token e expiração; **convite pendente conta contra `maxSeats`**, para o limite não ser burlável.
- `seats ativos + convites pendentes não expirados >= license.maxSeats` bloqueia novo convite com erro `SEAT_LIMIT_REACHED`.
- Desativar um seat libera a vaga imediatamente.
- O Owner é criado no wizard de primeira execução (`/setup`, só funciona com banco vazio) e é imutável: não pode ser desativado, excluído ou ter a role alterada.

### Members (parceiros/usuários)

- Cadastro público, com aprovação manual de um seat antes de poder operar.
- Contagem oficial para `maxUsers` = members **aprovados + pendentes de aprovação** (para nunca aprovar acima do limite).
- Enforcement em dois pontos: no `sign-up` (hook `before` do Better Auth) e na aprovação.
- Ao atingir o limite, a tela pública de cadastro exibe uma mensagem configurável (`instance_settings.signupClosedMessage`) e o painel dos seats mostra um medidor de uso (`487/500`).
- Members banidos ou reprovados liberam vaga.

---

## 5. Modelo de dados

### 5.1 Conta e autenticação

```
user
  id, name, email, emailVerified, image
  phone, cpf, cnpj                            # cpf/cnpj únicos
  street, number, complement, neighborhood, city, uf, cep
  accountType (seat | member)
  roleId          FK -> role (apenas para seats)
  isOwner         boolean (exatamente um; imutável)
  approved        boolean (apenas relevante para members)
  banned, banReason, banExpires
  referralCode    (4 caracteres, único)
  referredBy      (código de quem indicou; null = parceiro direto da plataforma)
  commissionsSuspended boolean       # true após 90 dias de inatividade (ver 5.9)
  pixKey
  lastLoginAt
  lastSeenChangelogAt                # marca o último changelog visto (ver 9.3)
  createdAt, updatedAt

session, account, verification            # tabelas padrão do Better Auth
```

### 5.2 Permissões e administração da instalação

```
role
  id, name, description
  permissions     jsonb                       # statements de access control
  isSystem        boolean                      # roles padrão não são editáveis
  createdAt, updatedAt

seat_invitation
  id, email, roleId FK -> role
  token, invitedById FK -> user
  expiresAt, acceptedAt
  createdAt

license_state
  id, lastValidatedAt, warningShownAt
  payload                                     # snapshot da licença validada

audit_log
  id, userId FK -> user
  action, resource, resourceId
  metadata        jsonb
  createdAt

instance_settings
  id, companyName, logoUrl, primaryColor
  publicSignupEnabled boolean
  signupClosedMessage
  createdAt, updatedAt
```

**Roles padrão** (seed):

| Role         | Permissões                                                        |
| ------------ | ----------------------------------------------------------------- |
| Owner        | todas (implícito)                                                 |
| Admin        | todas exceto `seats:manage` e `configuracoes:manage`              |
| Operador     | `envios:*`, `fichas:*`, `acoes:read`, `usuarios:read`             |
| Financeiro   | `financeiro:*`, `relatorios:read`, `usuarios:read`, `planos:read` |
| Visualizador | apenas leitura em tudo                                            |

**Recursos e ações** (statements de access control):

```ts
export const statements = {
  envios: ["read", "process", "export"],
  servicos: ["read", "create", "update", "delete"],
  usuarios: ["read", "approve", "update", "ban", "export"],
  seats: ["read", "manage"],
  acoes: ["read", "manage"],
  financeiro: ["read", "approve_withdrawals", "manage_coupons"],
  fichas: ["read", "process"],
  conteudo: ["manage"], // avisos, changelog
  relatorios: ["read"],
  configuracoes: ["manage"],
  planos: ["read", "manage"], // planos de assinatura dos members
} as const;
```

### 5.3 Catálogo

```
associacao                             # entidade independente, criada por seats
  id
  nome            text
  cnpj            varchar(14), único
  createdAt, updatedAt

services
  id, title, slug (único), description
  basePriceInCents integer
  isActive        boolean
  category        (servicos | consultas)
  associacaoId    FK -> associacao (nullable)
  requiresDocument boolean
  allowsSuccessPayment boolean         # permite pagamento no êxito (cobrança só ao concluir o serviço)
  publicLinkEnabled boolean            # gera link público por cliente, preenchido pelo próprio cliente final
  requiresSignature boolean            # o link público exige assinatura digital do cliente (requer publicLinkEnabled)
  coverImageUrl
  order           integer               # ordem de exibição (drag-and-drop)
  createdAt, updatedAt
  # sem coluna de "tipo": todo serviço é form builder + capacidades (booleans acima).
  # uma capacidade nova no futuro é uma nova coluna boolean, não um novo valor de enum.

form_field
  id, serviceId FK -> services (cascade)
  name, label, placeholder
  type            (text | email | phone | cpf | cnpj | number | currency |
                    select | textarea | file | date | address | city | state)
  required        boolean
  order           integer
  width           (full | half)         # default "full" — largura do campo no formulário (ver abaixo)
  options         jsonb                 # validações e opções (ex.: select.options)
  createdAt, updatedAt
```

**Associações**: cadastro simples (nome + CNPJ) mantido por seats, independente do catálogo — uma associação pode existir sem estar ligada a nenhum serviço. Ao criar ou editar um serviço, o seat opcionalmente vincula uma associação (`associacaoId`); a gestão de associações usa a mesma permissão `servicos:*`, por fazer parte da mesma área administrativa do catálogo.

**Reordenação e layout do form builder**: tanto `services.order` (lista de serviços) quanto `form_field.order` (campos dentro de um serviço) são reordenáveis por arrastar-e-soltar, via **dnd-kit** — a UI já solta um `PATCH` em lote com a nova sequência ao final do drag, sem precisar de uma tela de "salvar ordem" separada. O formulário renderiza os campos num grid de 2 colunas seguindo `order`: um campo `width = full` ocupa a linha inteira (span nas 2 colunas, sempre quebrando linha antes e depois dele); campos `width = half` ocupam uma coluna e se pareiam dois a dois na sequência — se sobrar um `half` sozinho (por estar no fim da lista ou seguido de um `full`), ele fica sozinho na própria metade da linha.

### 5.4 Envios / solicitações de serviço

Um envio tem um cabeçalho (`service_request`) e clientes relacionados em tabela própria — nenhum dado de cliente fica embutido em JSON.

```
service_request
  id
  userId          FK -> user (member solicitante)
  serviceId       FK -> services
  acaoId          FK -> acao (nullable)
  quantity        integer                # nº de clientes no envio, definido na criação
  totalPriceInCents integer
  status          (pending | processing | completed | cancelled | rejected)
  notes                                    # observações da equipe
  processedAt, processedById FK -> user
  paid            boolean
  paidAt
  paymentMode     (upfront | on_success)
  paymentStatus   (pending | confirmed | overdue | refunded | failed)
  asaasPaymentId, asaasCustomerId
  couponCode
  discountAmountInCents integer
  createdAt, updatedAt

service_request_customer               # 1 linha por cliente do envio
  id, serviceRequestId FK -> service_request (cascade)
  nome, documento         # documento indexado
  status          (aguardando | baixas_completas | baixas_negadas | entrar_em_contato)
  observacao
  processedAt, processedById FK -> user
  extracted       boolean
  extractedAt
  createdAt, updatedAt

service_request_field_value            # respostas dos campos personalizados, por cliente
  id, customerId FK -> service_request_customer (cascade)
  formFieldId     FK -> form_field
  value           text
  createdAt

service_request_document               # anexos do envio
  id, serviceRequestId FK -> service_request (cascade)
  customerId      FK -> service_request_customer (nullable — anexo geral ou de um cliente)
  url             # objeto no S3
  name, mimeType, size
  uploadedById    FK -> user (nullable — nulo quando enviado pelo cliente final)
  origin          (partner | end_client | system)
  createdAt
```

Fluxo de criação: o member preenche um cliente diretamente pelo formulário do serviço, ou importa uma planilha com vários clientes de uma vez — cada linha vira um `service_request_customer`, e as colunas que baterem com os campos personalizados do serviço viram `service_request_field_value` daquele cliente. Quando o serviço tem `publicLinkEnabled = true`, cada cliente ganha também um `public_submission` com link próprio para o cliente final preencher (e assinar, se `requiresSignature = true`) os seus dados — ver 5.6.

Fluxo de pagamento: envio(s) do mesmo member podem ser agrupados numa única cobrança PIX via Asaas; webhook confirma o pagamento, marca `paid`/`paidAt` e dispara o processamento de comissões da cadeia de indicação.

Consulta pública: a rota `(public)/consulta-publica` deixa qualquer pessoa, sem login, digitar um CPF/CNPJ e ver o status dos envios vinculados àquele documento — um `WHERE documento = $1` direto em `service_request_customer` (é por isso que o campo é indexado desde o desenho da tabela), sem expor nenhum outro dado do cliente ou de qual member é responsável pelo envio.

### 5.5 Campanhas

```
acao
  id, nome
  dataInicio, dataFim
  statusSpc, statusBoaVista, statusSerasa, statusCenprotNacional, statusCenprotSp
                  (aguardando_baixas | baixas_iniciadas | baixas_completas) — um por órgão
  visivel         boolean
  permiteEnvios   boolean
  responsavel                              # campo interno da equipe
  custoProcesso                            # campo interno da equipe
  createdById     FK -> user
  createdAt, updatedAt
```

### 5.6 Preenchimento e assinatura pública

Quando um serviço tem `publicLinkEnabled = true`, cada cliente do envio ganha um link público para preencher seus próprios dados; se o serviço também tiver `requiresSignature = true`, o link exige assinatura digital antes de concluir. Tudo o que o cliente final envia — assinatura, documentos — é armazenado no S3.

```
public_submission                        # 1 por cliente de serviço com link público habilitado
  id
  customerId      FK -> service_request_customer (único)
  token           text, único              # link público de preenchimento
  status          (aguardando_preenchimento | preenchido | documentos_enviados)
  signatureUrl                              # PNG da assinatura desenhada, no S3 (apenas quando requiresSignature=true)
  signedDocumentUrl                         # PDF final gerado com os dados preenchidos + assinatura, no S3
  signedAt
  retroactiveDate                           # data retroativa aleatória (até 60 dias), usada
                                             # apenas na linha "Local e data" do documento gerado
  createdAt, updatedAt
```

Os dados que o cliente final preenche (nome, documento, respostas dos campos personalizados) são gravados diretamente em `service_request_customer` e `service_request_field_value` — o `public_submission` guarda só o mecanismo do link e a assinatura, sem duplicar dados do cliente.

Regras de upload e assinatura:

- Todo upload (parceiro, equipe ou cliente final) usa **URL pré-assinada do S3** — o arquivo não passa pelo servidor da aplicação; a server function valida sessão/token, tipo e tamanho antes de emitir a URL, e a linha em `service_request_document` só é gravada após a confirmação do upload.
- O cliente final só pode enviar arquivos enquanto o token do `public_submission` estiver válido e no status correto; os uploads dele viram `service_request_document` com `origin = end_client`, ligados ao `customerId`.
- Quando o serviço exige assinatura, ao concluir o sistema monta o PDF (dados preenchidos + imagem da assinatura), salva no S3 e grava a URL em `signedDocumentUrl`.
- Estrutura de chaves sugerida: `envios/{serviceRequestId}/{customerId}/...` para anexos e `submissions/{submissionId}/assinatura.png` / `submissions/{submissionId}/documento-assinado.pdf`.

### 5.7 Rede de indicação e comissões

```
commission
  id
  userId          FK -> user (quem recebe a comissão)
  serviceRequestId FK -> service_request
  payerUserId     FK -> user (quem pagou o envio)
  amountInCents   integer
  status          (pending | available | paid | cancelled)
  description
  level           text                      # nível na cadeia de indicação (1 = direto)
  availableAt     timestamp                 # createdAt + 7 dias, preenchido na criação
  paidAt
  createdAt, updatedAt

user_service_price                          # preço de revenda por member × serviço
  id, userId FK -> user, serviceId FK -> services
  costPriceInCents   integer                 # o que este member paga
  resalePriceInCents integer                 # o que este member cobra da própria rede
  isActive        boolean
  createdAt, updatedAt

user_balance
  id, userId FK -> user, único
  availableBalanceInCents, pendingBalanceInCents, totalWithdrawnInCents   integer
  updatedAt

withdrawal
  id, userId FK -> user
  amountInCents   integer
  status          (pending | approved | paid | rejected)
  requestedAt
  processedAt, processedById FK -> user
  notes
  createdAt, updatedAt
```

Regras:

- Quando um envio é pago, a comissão sobe a cadeia de indicação (`referredBy`) até no máximo 10 níveis; cada nível recebe `(resalePriceInCents − costPriceInCents) × quantity` do próprio nível. O Owner e os seats não recebem comissão; um member com `commissionsSuspended = true` também é pulado na cadeia (ver 5.9).
- Toda comissão nasce com `status = pending` e `availableAt = createdAt + 7 dias` — só pode ser incluída num saque depois dessa data. O valor entra em `user_balance.pendingBalanceInCents` na criação.
- Cron diário `promote-commissions`: toda comissão `pending` cujo `availableAt` já passou vira `available`, e o valor correspondente migra de `pendingBalanceInCents` para `availableBalanceInCents` em `user_balance`.
- Uma solicitação de saque (`withdrawal`) só pode ser criada até o limite de `availableBalanceInCents` — nunca sobre `pendingBalanceInCents`.

### 5.8 Assinatura da plataforma (plano e cobrança dos members)

Cada member precisa manter uma assinatura ativa (ou estar em trial) para operar — mesma régua de acesso que bloqueia a área logada quando o plano vence. A cobrança é recorrente, via Asaas (mesmo gateway usado nos envios).

```
plan
  id, name, description
  cycle           (MONTHLY | QUARTERLY | SEMIANNUALLY | ANNUALLY)
  priceInCents    integer
  currency        text
  warningDays     jsonb int[]              # dias de antecedência para avisar do vencimento (ex.: [5, 3, 1])
  isActive        boolean
  displayOrder    integer
  createdAt, updatedAt

subscription
  id, userId FK -> user (member)
  planId          FK -> plan
  status          (trial | pending | active | past_due | canceled | expired)
  startDate, endDate, trialExpiresAt, canceledAt
  currentPeriodStart, currentPeriodEnd
  asaasSubscriptionId, asaasCustomerId
  createdAt, updatedAt

subscription_notice                        # idempotência dos avisos de vencimento
  id, subscriptionId FK -> subscription
  daysBeforeExpiration integer              # qual aviso do plano (ex.: 5 ou 1)
  sentAt
```

Regras:

- Acesso à área logada exige `status` em `trial` (dentro do prazo) ou `active` — gate aplicado no `beforeLoad` da área de members e reforçado na server function; falhar redireciona para `/sem-acesso?motivo=assinatura`.
- Os dias de aviso são definidos por plano (`plan.warningDays`), não fixos no sistema — um plano avisa em `[5, 3 e 1]`, outro pode ter intervalos diferentes.
- Cron diário `check-subscription-expiration`: para cada assinatura `trial`/`active` cujo vencimento (`trialExpiresAt`/`currentPeriodEnd`) está a N dias (N ∈ `plan.warningDays`) e ainda sem `subscription_notice` para aquele N, envia e-mail via Resend avisando do vencimento e do risco de perder acesso, parceiros e comissões conforme os termos da plataforma, e registra o aviso.
- Ao vencer sem confirmação de pagamento (webhook Asaas), o mesmo cron marca `status = expired` e o acesso passa a ser bloqueado na próxima requisição.
- Uma renovação confirmada limpa os `subscription_notice` do período anterior, reiniciando o ciclo de avisos para o próximo vencimento.

### 5.9 Inatividade de members

Inatividade é medida a partir de `user.lastLoginAt`. Um cron diário cuida de dois efeitos: avisos por e-mail em marcos de 30/45/60/75/90 dias, e a perda de direitos ao completar 90 dias.

```
inactivity_notice                          # idempotência dos avisos de inatividade
  id, userId FK -> user
  thresholdDays   integer                   # 30 | 45 | 60 | 75 | 90
  sentAt
```

Regras, executadas pelo cron diário `check-user-inactivity`:

- Aos **30, 45, 60 e 75 dias** sem login: se ainda não existe `inactivity_notice` para aquele marco, envia e-mail via Resend avisando da inatividade e das consequências de chegar a 90 dias, e registra o aviso.
- Aos **90 dias** sem login (e ainda sem `inactivity_notice` para o marco 90):
  - envia o e-mail final de aviso e marca `user.commissionsSuspended = true` — o member para de entrar na cadeia de comissão (é pulado como o Owner/seats já são) e qualquer comissão dele ainda em `pending` (dentro da carência de 7 dias, ainda não liberada para saque) é cancelada;
  - todo member cujo `referredBy` aponte para este usuário é **revertido a parceiro direto da plataforma** (`referredBy` passa a `null`) — a rede dele deixa de estar embaixo do usuário inativo e passa a gerar comissão a partir do topo da cadeia.
- Um novo login atualiza `lastLoginAt` e reinicia o relógio de inatividade — os `inactivity_notice` do ciclo encerrado são apagados, para o próximo ciclo (se vier a ocorrer) gerar avisos de novo. **A suspensão de comissões e a reversão de rede feitas ao completar 90 dias não são desfeitas automaticamente** — exigem ação manual de um seat com permissão `usuarios:update`, já que reconectar uma rede de indicação afeta comissões futuras de terceiros.

### 5.10 Cupons

```
coupon
  id, code (único)
  discountType    (percentage | fixed)
  discountValue   integer                   # fixed: centavos; percentage: pontos-base (1500 = 15,00%)
  usageLimit      integer (nullable = ilimitado)
  usageCount      integer
  maxUsesPerUser  integer (nullable = ilimitado)
  active          boolean
  validFrom, validUntil
  createdBy       FK -> user
  createdAt, updatedAt

coupon_usage
  id, couponId FK -> coupon, userId FK -> user, serviceRequestId FK -> service_request
  discountAmountInCents integer
  usedAt
```

### 5.11 Conteúdo e comunicação

```
announcement
  id, title, description
  active          boolean
  premiumOnly     boolean
  createdAt, updatedAt

changelog
  id, title, slug (único), summary, content
  published       boolean
  publishedAt
  createdById     FK -> user
  createdAt, updatedAt

notification
  id, userId FK -> user
  type            (withdrawal_request | withdrawal_approved | withdrawal_paid |
                    withdrawal_rejected | commission_received | system)
  title, message
  link            # rota opcional para redirecionar
  relatedId       # id relacionado (ex.: withdrawalId)
  read            boolean
  createdAt, readAt

feedback
  id
  userId          FK -> user (nullable)
  type            (SUGGESTION | BUG | PRAISE | OTHER)
  content
  createdById     FK -> user (nullable — permite feedback público sem sessão)
  createdAt, updatedAt
```

---

## 6. Permissões — enforcement

| Camada                   | Onde                                                                                                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Rota                     | `beforeLoad` do layout `(admin)` exige `accountType === "seat"`; cada rota exige a permissão do módulo correspondente; falha redireciona para `/sem-acesso`  |
| Server function          | middleware `requirePermission("recurso:acao")` — fonte da verdade, nunca confiar só na rota                                                                  |
| UI                       | hook `usePermissions()` esconde itens de menu e ações que a role não permite                                                                                 |
| Limites do plano         | `requireSeatCapacity()` / `requireUserCapacity()` nas server functions de convite e aprovação                                                                |
| Feature flags da licença | `beforeLoad` da rota do módulo + `license.hasFeature()` na server function; falha redireciona para `/sem-acesso?motivo=licenca`                              |
| Assinatura do member     | `requireActiveSubscription()` no `beforeLoad` da área logada de members + reforço na server function; falha redireciona para `/sem-acesso?motivo=assinatura` |

**Auditoria**: `audit_log` registra operações sensíveis — aprovar member, processar envio, aprovar saque, alterar preço, convidar seat, alterar role, suspender comissões e reverter rede por inatividade (ação do sistema) — via middleware das server functions e dos crons.

---

## 7. Integrações externas

| Integração | Uso                                                                                                                    |
| ---------- | ---------------------------------------------------------------------------------------------------------------------- |
| **Asaas**  | único gateway de pagamento — cobrança PIX avulsa dos envios de serviço e cobrança recorrente da assinatura dos members |
| **S3**     | documentos anexados, capas de serviço, assinaturas, PDFs assinados — sempre via URL pré-assinada                       |
| **Resend** | reset de senha, convite de seat, avisos de vencimento de assinatura, avisos de inatividade, notificações transacionais |

A cobrança da **licença da instalação** (seats/members do plano contratado) continua fora do produto, entre o fornecedor da plataforma e a empresa contratante — é um contrato separado da assinatura que os members pagam para operar dentro da instalação.

---

## 8. Setup e deploy

Cada cliente contratante recebe uma instalação isolada:

- **Um Worker Cloudflare por instalação**: build do TanStack Start com o preset Cloudflare do Nitro, deploy via Wrangler — sem contêiner, sem processo persistente. Cada cliente contratante tem seu próprio Worker (rota/domínio dedicado), seu próprio projeto Neon e seus próprios namespaces de KV (ver 9.2/9.3).
- **Wizard de primeira execução** (`/setup`, só disponível com banco vazio): valida a `LICENSE_KEY`, cria o Owner, configura `instance_settings` (nome, logo, cor), roda as migrations e o seed de roles padrão.
- Migrations aplicadas via `drizzle-kit migrate` a partir do pipeline de deploy (CI), não de um entrypoint de contêiner — nunca `db push` em produção.
- `nodejs_compat` habilitado no `wrangler.jsonc` — Better Auth e Drizzle dependem de algumas APIs Node (crypto, buffer) que só existem no Worker com essa flag ligada.

### Variáveis de ambiente

Em produção, os segredos (tudo abaixo exceto `BETTER_AUTH_URL`) são configurados via `wrangler secret put`, nunca em texto plano no `wrangler.jsonc`.

```
DATABASE_URL=                # connection string HTTP da Neon (ver 9.1)
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=            # domínio da instalação
LICENSE_KEY=                # licença assinada com plano e limites
ASAAS_API_KEY=               # conta Asaas da empresa contratante (envios avulsos + assinaturas dos members)
S3_BUCKET=
S3_REGION=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
RESEND_API_KEY=
RESEND_FROM_EMAIL=
```

---

## 9. Infraestrutura de dados e cache

O banco é **Neon** (Postgres serverless, com autosuspend do compute). Rodando em **Cloudflare Workers**, não existe processo persistente para segurar um pool de conexões — cada requisição é um isolate próprio, potencialmente em qualquer ponto de presença da Cloudflare. Isso muda duas coisas: o driver do banco (9.1) e onde um "cache em memória" pode efetivamente viver (9.2/9.3) — um `Map` global sobrevive só dentro de um isolate, nunca é compartilhado entre eles. As regras abaixo existem tanto para reduzir o volume de query (e não estourar as horas de compute do plano Neon) quanto para ter um cache que realmente funcione nesse runtime.

### 9.1 Conexão com o banco

- Driver: `drizzle-orm/neon-http` (`@neondatabase/serverless`, fetch-based) para a maior parte das queries — cada query é uma chamada HTTP isolada, sem pool para gerenciar, o modelo nativo de um Worker (isolate por requisição, sem processo persistente para segurar conexões).
- `drizzle-orm/neon-serverless` (driver WebSocket da Neon, com `db.transaction()` completo) só nos poucos fluxos que precisam de transação interativa de verdade — ex.: promover uma comissão nível a nível, reservar um seat atomicamente. O driver HTTP não sustenta transação multi-passo com lógica condicional no meio.
- Um projeto Neon por instalação, coerente com o isolamento físico já definido na seção 3 — o autosuspend de cada instalação é independente e reflete o tráfego real daquele cliente.

### 9.2 Cache de sessão e permissões

O objetivo é que "está logado?", "é seat?", "tem a permissão X?" não gerem consulta ao banco a cada requisição. Como não há memória compartilhada entre isolates, cada camada usa o armazenamento certo para o que precisa guardar:

| O que verifica                             | Onde fica em cache                                                                                                                                                                                         | Invalidação                                                                                        |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| "Está logado? Quem é?"                     | **Cookie cache do Better Auth** (`session.cookieCache`, sessão assinada no cookie, sem round-trip ao banco dentro do `maxAge`) — funciona igual em qualquer isolate, pois o estado viaja no próprio cookie | Expira sozinho no `maxAge` (curto, ex.: 60–120s); revogado explicitamente no logout e no banimento |
| "Sessão dentro da mesma navegação"         | Contexto do `beforeLoad` — computada uma vez no layout e propagada aos loaders filhos, nunca recalculada por rota aninhada                                                                                 | Vale só para a requisição atual                                                                    |
| "Quais as permissões da role X?"           | **Cloudflare Workers KV** (namespace de permissões, ver `core/cache`), já que roles mudam raramente e o valor precisa ser visto por qualquer isolate/PoP                                                   | Invalidação write-through: a server function de editar role grava a nova entrada no KV ao salvar   |
| "A licença está válida? Quais os limites?" | `core/license`, decodificada da `LICENSE_KEY` a cada boot de isolate — decisão local, não depende de estado compartilhado                                                                                  | Reprocessada a cada novo isolate; sem custo de rede                                                |

Regra de segurança: mudanças sensíveis (banir usuário, aprovar/reprovar, suspender comissões, trocar a role de um seat) **invalidam explicitamente** a sessão cacheada daquele usuário na hora — não esperam o `maxAge` do cookie cache vencer. Caso contrário, um usuário banido continuaria com acesso pelo tempo restante do cache.

### 9.3 Changelog: notificação de atualização sem localStorage

Hoje "há atualização nova?" é resolvido no localStorage do navegador — não sincroniza entre dispositivos e não dá para saber, do lado do servidor, quem já viu o quê. A troca:

- `user.lastSeenChangelogAt` (ver 5.1) guarda quando aquele usuário marcou o changelog como visto — server-tracked, funciona em qualquer dispositivo que ele logar.
- O `publishedAt` do changelog mais recente fica em **Cloudflare Workers KV** (mesmo namespace de `core/cache`), atualizado por **write-through** no momento em que um seat publica um novo changelog (a própria server function de criar changelog escreve no KV) — sem nunca precisar de um `SELECT MAX(publishedAt)` a cada carregamento de página, e visível em qualquer isolate/PoP que atenda a requisição.
- "Tem changelog novo?" vira uma comparação em memória (`latestChangelog.publishedAt > user.lastSeenChangelogAt`), computada junto do resto do contexto de sessão no `beforeLoad` do layout autenticado — zero query extra.
- Marcar como visto é a única escrita: `lastSeenChangelogAt = now()`, disparada quando o usuário abre/fecha o painel de changelog — ação pouco frequente, sem impacto no volume de queries.

## 10. Roteiro de implementação

1. **Fundação**: projeto TanStack Start + Drizzle + Better Auth + shadcn/ui; schema completo do banco; wizard de setup; seed de roles.
2. **Infraestrutura de dados**: driver HTTP do Neon, cookie cache de sessão, cache de permissões e do changelog no Workers KV (`core/cache`) — construídos junto da fundação, para o projeto já nascer sem risco de estourar os limites do banco nem depender de estado que o runtime de Worker não sustenta.
3. **Licença e RBAC**: validação de licença, limites de seats/members, convite de seats, middleware de permissões — construídos junto da fundação, não como retrofit.
4. **Catálogo**: services + form builder + preços de revenda por member.
5. **Envios**: service requests normalizados (customer, field_value, document) + importação de planilha + pagamento Asaas + webhook + processamento pela equipe.
6. **Rede**: indicações, comissões multinível (com carência de 7 dias para saque), saldos, saques, cupons.
7. **Campanhas e preenchimento público**: ações por órgão + link público de preenchimento/assinatura com upload no S3.
8. **Assinatura dos members**: plano, cobrança recorrente via Asaas, gate de acesso e avisos de vencimento.
9. **Rotinas automáticas**: crons diários de promoção de comissões (`pending → available`), avisos e expiração de assinatura, avisos e efeitos de inatividade.
10. **Satélites**: dashboard, avisos, changelog, notificações, feedback, consulta pública.
