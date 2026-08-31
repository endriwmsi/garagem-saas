/**
 * Guia de uso do Garagem SaaS, escrito para as pessoas que operam a oficina no
 * dia a dia (atendentes, gerentes e mecânicos) — sem jargão de programação.
 *
 * Fonte única de verdade: a rota pública `/docs` renderiza este texto e o botão
 * "Abrir versão para copiar" leva para `/docs/raw`, que mostra exatamente o
 * conteúdo abaixo em texto puro, pronto para colar em instruções de IA.
 */
export const GUIA_MARKDOWN = `# Garagem SaaS — Guia de uso da oficina

O Garagem SaaS é o sistema onde a sua oficina organiza tudo o que acontece com
cada carro que entra: quem é o cliente, qual o veículo, qual o problema, quanto
vai custar, quem vai consertar e em quanto tempo fica pronto.

Cada oficina tem a sua própria instalação do sistema. O que você cadastra aqui
não aparece para nenhuma outra oficina.

## Quem usa o sistema

- **Atendente / recepção**: cadastra clientes e veículos, abre a Ordem de
  Serviço, monta o orçamento e acompanha o carro até a entrega.
- **Gerente / dono**: tudo o que o atendente faz, mais o controle da equipe,
  das permissões, dos preços de peça e das mensagens automáticas.
- **Mecânico**: recebe os carros que são atribuídos a ele e vai avançando as
  etapas do serviço pelo painel da oficina.
- **Estoque e RH**: cada cargo enxerga só a parte que lhe cabe — o pessoal de
  estoque cuida das peças e das entradas/saídas; o RH cuida da remuneração e do
  PIN da equipe. O que cada cargo pode ver e fazer é definido pelas permissões,
  que o dono ajusta.

**O cliente final nunca entra no sistema.** Ele não tem login nem senha. Todo
contato com o cliente sai da oficina para o WhatsApp dele. Quando o cliente
aprova ou recusa um orçamento por telefone ou pessoalmente, é o atendente ou o
mecânico que registra isso aqui dentro — movendo a OS para a etapa seguinte do
quadro.

## A Ordem de Serviço (OS)

A OS é o coração do sistema. Uma OS reúne, num lugar só:

- o **cliente** e o **veículo**;
- o **diagnóstico** (o que o carro tem);
- o **orçamento**: a lista de serviços e a lista de peças, cada um com preço;
- o **prazo estimado** de entrega;
- o **mecânico responsável**.

### Como a OS anda pela oficina

A OS passa por **etapas**. De fábrica elas são "Recebido", "Diagnóstico",
"Aguardando aprovação", "Em execução", "Pronto" e "Entregue" — mas são
configuráveis: cada oficina ajusta os nomes, as cores e a ordem que fazem
sentido para ela.

Existe um **quadro visual** (parecido com um quadro de post-its) onde cada
coluna é uma etapa e cada cartão é uma OS. Você arrasta o cartão de uma coluna
para outra para mover o carro de etapa. Toda mudança de etapa fica registrada
no histórico da OS, com data e hora.

### O que dá para mudar depois que a OS foi aberta

Para evitar confusão de estoque e de valores, **a lista de serviços e de peças
fica travada** depois que a OS é criada. Se precisar acrescentar peça ou
serviço, converse com o gerente — hoje isso é feito com cuidado, caso a caso.

O que continua editável depois: o **diagnóstico**, o **texto de aprovação** que
vai para o cliente, o **mecânico responsável** e o **prazo**.

### Atribuição automática de mecânico

Ao abrir a OS, você pode escolher o mecânico ou **deixar em branco**. Deixando
em branco, o sistema escolhe sozinho o mecânico com menos carros na mão naquele
momento. Se dois estão empatados, ele prefere quem está mais perto de terminar
os serviços atuais.

Um mecânico que deixou um carro parado numa etapa final (como "Pronto") por
várias horas volta
a contar como disponível, mesmo sem ter fechado aquela OS — assim ele não fica
"preso" a um carro que já está só esperando o cliente buscar.

## Peças, preço e estoque

Cada peça tem um **preço de custo** e uma **margem de lucro** (uma porcentagem
ou um valor fixo em reais). O **preço de venda é sempre calculado pelo
sistema** a partir do custo mais a margem — você não digita o preço de venda na
mão.

O **estoque** funciona por movimentações: toda entrada e toda saída de peça
fica registrada. O saldo é a soma dessas movimentações, nunca um número solto
que alguém edita. Quando uma peça entra numa OS, a saída do estoque é lançada
automaticamente.

Quando a peça entra na OS, o preço daquele momento fica **congelado** naquela
OS. Se você mudar a margem da peça depois, as OS antigas continuam com o preço
que tinham quando foram feitas.

## Mensagens automáticas por WhatsApp

O sistema pode mandar mensagem sozinho para o cliente em duas situações:

1. **Quando a OS chega numa etapa específica** — normalmente a etapa de
   aprovação de orçamento. A oficina escreve o texto padrão uma vez, e o
   sistema preenche o nome do cliente, o veículo, a placa e o valor total.
2. **No aniversário do cliente** — uma vez por dia o sistema verifica quem faz
   aniversário e manda a mensagem de parabéns configurada.

Para isso funcionar, a oficina precisa ter conectado um serviço de WhatsApp na
tela de Integrações. Existem duas opções e a oficina escolhe uma:

- **WhatsApp oficial (Meta)**: mais seguro, sem risco para o número, mas tem
  custo por conversa e exige textos aprovados antes pela Meta.
- **WhatsApp não-oficial (Evolution)**: sem custo por mensagem e mais flexível,
  porém **existe risco de o número ser bloqueado** pelo WhatsApp.

Se nenhum WhatsApp estiver conectado, a mudança de etapa acontece normalmente —
só a mensagem não sai, e isso fica anotado no histórico da OS.

## Lembretes de manutenção recorrente

No catálogo, um serviço pode ser marcado como **recorrente** e receber um
**intervalo recomendado em dias** (por exemplo, "troca de óleo a cada 180
dias"). Uma vez por dia o sistema olha, veículo por veículo, quando foi a
última vez que aquele serviço recorrente foi feito. Se já passou do prazo, ele
cria um **aviso interno** (o sininho de notificações) para o mecânico
responsável por aquele veículo — não é uma mensagem para o cliente. O mesmo
aviso não se repete todo dia: há uma folga de alguns dias antes de lembrar de
novo.

Na ficha do veículo dá para ver a situação de cada serviço recorrente: em dia
ou vencido.

## Painel de mecânicos

O **Painel de mecânicos** foi feito para ficar aberto num computador ou tablet
compartilhado na área de serviço da oficina. Ele se atualiza sozinho de tempos
em tempos, sem ninguém precisar recarregar a página.

- Mostra um quadro por mecânico, com os carros que estão com ele, a etapa atual
  de cada um e há quanto tempo o carro está naquela etapa.
- Para **avançar um carro para a próxima etapa**, o mecânico toca no carro e
  digita o **PIN** dele (4 a 6 dígitos).

O **PIN não é a senha da conta**. Ele serve só para identificar qual mecânico
está no computador compartilhado naquele momento. Quem cadastra o PIN de cada
mecânico é o dono ou o RH, na tela da equipe. Depois de salvo, o PIN nunca mais
é mostrado — se o mecânico esquecer, cadastra-se um novo.

Um mecânico só consegue avançar os carros que são responsabilidade dele. No
quadro visual (do atendimento) qualquer pessoa autorizada pode mover qualquer
OS; no painel da oficina, não.

## Impressão da OS

Cada OS tem um botão de imprimir. Ele abre uma versão limpa, só com os dados da
OS, e chama a impressão do navegador. Para gerar um PDF, use a opção "Salvar
como PDF" da própria janela de impressão.

## Contas e acesso

Ninguém se cadastra sozinho. Uma nova pessoa só entra na oficina por
**convite**: o dono ou o RH envia o convite, a pessoa abre o link, cria o
usuário e a senha, e pronto.

No login, dá para entrar com o e-mail ou com o nome de usuário, no mesmo campo.

Cada pessoa tem um **cargo** (atendente, mecânico, estoque, RH etc.) e o cargo
decide o que ela pode ver e fazer. Os cargos podem ser ajustados pelo dono.

---

## Tutorial: um carro do começo ao fim

**Cenário:** a Dona Marta liga dizendo que o Onix dela está fazendo um barulho
na frente. Ela vai levar o carro hoje à tarde.

1. **Cadastrar a cliente (se ela ainda não existe).** Em "Clientes", clique em
   "Novo cliente" e preencha nome, telefone/WhatsApp e, de preferência, a data
   de nascimento (é o que liga a mensagem de aniversário).

2. **Cadastrar o veículo.** Na ficha da Dona Marta, adicione o veículo: modelo
   Onix, placa, ano. O veículo fica ligado a ela.

3. **Abrir a Ordem de Serviço.** Em "Ordens de Serviço" → "Nova OS":
   - selecione a cliente e o veículo;
   - escreva o diagnóstico ("barulho na suspensão dianteira, verificar
     bandeja e amortecedores");
   - adicione os serviços do catálogo (ex.: "Troca de bandeja") e as peças
     (ex.: "Bandeja dianteira LE", quantidade 1). O sistema calcula o valor de
     cada peça e o total;
   - defina um prazo ("2 dias úteis");
   - deixe o mecânico em branco para o sistema escolher, ou selecione um.

   Ao salvar, a OS nasce na primeira etapa do quadro, a peça sai do estoque e o
   histórico registra "OS criada".

4. **Falar o orçamento com a cliente.** Mova a OS para "Aguardando aprovação"
   no quadro. Se o WhatsApp estiver conectado e houver uma mensagem automática
   configurada para essa etapa, a Dona Marta recebe o resumo e o valor. Ela
   responde por telefone que aprova.

5. **Registrar a aprovação e liberar o serviço.** Mova a OS para "Em execução".
   O carro agora aparece no painel do mecânico responsável.

6. **O mecânico executa.** Na área de serviço, o mecânico vê o Onix no painel.
   Ao terminar, ele digita o PIN e avança a etapa: "Em execução" → "Pronto".

7. **Entregar o carro.** Quando a Dona Marta busca o carro, o atendente imprime
   a OS (ou salva em PDF), faz o acerto do pagamento com ela e move a OS para
   "Entregue". O carro sai do painel do mecânico e ele fica livre para o
   próximo.

8. **Depois.** No aniversário da Dona Marta, se a mensagem de aniversário
   estiver ligada, ela recebe os parabéns da oficina automaticamente.
`;
