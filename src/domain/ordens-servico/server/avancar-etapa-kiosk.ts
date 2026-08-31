import { createServerFn } from "@tanstack/react-start";
import { asc, eq, gt } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { verifyPin } from "#/domain/equipe/lib/pin";
import { moverParaEstagio } from "../lib/mover-estagio";
import { avancarEtapaKioskSchema } from "../schemas/ordem-servico";

/**
 * Avanço de etapa pelo painel de mecânicos (kiosk) — diferente do
 * `update-estagio.ts` genérico do kanban, aqui só o próprio mecânico
 * responsável pode avançar a OS dele, confirmado pelo PIN (não é uma troca
 * de senha de conta, só identificação no computador compartilhado).
 */
export const avancarEtapaKiosk = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("ordens_servico:update")])
	.validator(avancarEtapaKioskSchema)
	.handler(async ({ data }) => {
		const [funcionario] = await db
			.select({
				pinHash: schema.funcionario.pinHash,
				nome: schema.user.name,
			})
			.from(schema.funcionario)
			.innerJoin(schema.user, eq(schema.user.id, schema.funcionario.userId))
			.where(eq(schema.funcionario.id, data.funcionarioId))
			.limit(1);

		if (
			!funcionario?.pinHash ||
			!(await verifyPin(data.pin, funcionario.pinHash))
		) {
			throw new Error("PIN inválido.");
		}

		const [ordemServico] = await db
			.select({
				estagioId: schema.ordemServico.estagioId,
				mecanicoResponsavelId: schema.ordemServico.mecanicoResponsavelId,
			})
			.from(schema.ordemServico)
			.where(eq(schema.ordemServico.id, data.ordemServicoId))
			.limit(1);

		if (!ordemServico) {
			throw new Error("Ordem de serviço não encontrada.");
		}

		if (ordemServico.mecanicoResponsavelId !== data.funcionarioId) {
			throw new Error("Esta ordem de serviço não é sua.");
		}

		const [estagioAtual] = await db
			.select({ ordem: schema.estagioFunil.ordem })
			.from(schema.estagioFunil)
			.where(eq(schema.estagioFunil.id, ordemServico.estagioId))
			.limit(1);

		if (!estagioAtual) {
			throw new Error("Estágio atual não encontrado.");
		}

		const [proximoEstagio] = await db
			.select({ id: schema.estagioFunil.id })
			.from(schema.estagioFunil)
			.where(gt(schema.estagioFunil.ordem, estagioAtual.ordem))
			.orderBy(asc(schema.estagioFunil.ordem))
			.limit(1);

		if (!proximoEstagio) {
			throw new Error("Esta ordem de serviço já está no último estágio.");
		}

		return moverParaEstagio(
			data.ordemServicoId,
			proximoEstagio.id,
			`por ${funcionario.nome} via painel`,
		);
	});
