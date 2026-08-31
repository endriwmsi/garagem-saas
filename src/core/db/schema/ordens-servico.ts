import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";
import { user } from "./auth";
import { services } from "./catalog";
import { cliente } from "./clientes";
import { estagioFunil } from "./crm";
import { funcionario } from "./equipe";
import { peca } from "./pecas";
import { veiculo } from "./veiculos";

// Núcleo do produto (Fase 7 do plano de implementação). `valorTotalCentavos`
// é sempre recalculado no servidor a partir dos itens de serviço + peças —
// nunca aceito direto do client, mesma disciplina de `precoVendaCentavos` em
// `peca` (Fase 5).
export const ordemServico = pgTable("ordem_servico", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	clienteId: text()
		.notNull()
		.references(() => cliente.id, { onDelete: "restrict" }),
	veiculoId: text()
		.notNull()
		.references(() => veiculo.id, { onDelete: "restrict" }),
	mecanicoResponsavelId: text().references(() => funcionario.id),
	estagioId: text()
		.notNull()
		.references(() => estagioFunil.id),
	// Timestamp da última mudança de estágio (gravado na criação e sempre
	// que `estagioId` muda, ver `domain/ordens-servico/lib/mover-estagio.ts`)
	// — usado pra calcular há quanto tempo a OS está parada no estágio atual
	// (regra de disponibilidade do mecânico, `pick-mecanico.ts`).
	estagioAlteradoEm: timestamp({ withTimezone: true }).notNull().defaultNow(),
	// Texto livre do mecânico: o que aconteceu, peças/itens com problema, o
	// que precisa trocar.
	diagnostico: text(),
	// Resumo pro cliente aprovar (base da mensagem de WhatsApp na Fase 10) —
	// editável à parte do diagnóstico, que é uso interno.
	descricaoAprovacao: text(),
	valorTotalCentavos: integer().notNull().default(0),
	prazoEstimado: timestamp({ withTimezone: true }),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

// Snapshot de título/preço no momento em que o item entrou na OS — preço
// pode ser sobrescrito por OS, e o catálogo pode mudar depois sem afetar OS
// já criadas.
export const ordemServicoItemServico = pgTable("ordem_servico_item_servico", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	ordemServicoId: text()
		.notNull()
		.references(() => ordemServico.id, { onDelete: "cascade" }),
	servicoId: text().references(() => services.id),
	descricao: text().notNull(),
	precoCentavos: integer().notNull(),
	// Preenchido só quando o item é cobrado por tempo trabalhado — nesse caso
	// `precoCentavos` é sempre `round(minutosTrabalhados / 60 * valorHoraCentavos)`,
	// calculado no servidor a partir de `instanceSettings.valorHoraCentavos`
	// (nunca aceito do client, mesma disciplina de preço do resto do domínio).
	// Nulo quando o item usa preço fixo do catálogo.
	minutosTrabalhados: integer(),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

// `precoUnitarioCentavos` trava o preço de venda (já com margem) no momento
// da seleção — nunca recalcula se a margem da peça mudar depois (seção da
// Fase 7: "preço de venda travado no momento da seleção").
export const ordemServicoItemPeca = pgTable("ordem_servico_item_peca", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	ordemServicoId: text()
		.notNull()
		.references(() => ordemServico.id, { onDelete: "cascade" }),
	pecaId: text()
		.notNull()
		.references(() => peca.id, { onDelete: "restrict" }),
	descricao: text().notNull(),
	quantidade: integer().notNull(),
	precoUnitarioCentavos: integer().notNull(),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

// Timeline da OS — todo evento relevante (criação, mudança de estágio) vira
// uma linha aqui, nunca só um `updatedAt` sobrescrito.
export const ordemServicoEvento = pgTable("ordem_servico_evento", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	ordemServicoId: text()
		.notNull()
		.references(() => ordemServico.id, { onDelete: "cascade" }),
	tipo: text().notNull(),
	descricao: text().notNull(),
	userId: text().references(() => user.id),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
