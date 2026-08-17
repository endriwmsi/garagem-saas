import { createServerFn } from "@tanstack/react-start";
import { eq, or } from "drizzle-orm";
import { auth } from "#/core/auth/config";
import { getOwnerReferralCode } from "#/core/auth/referral-code";
import { db, schema } from "#/core/db";
import { requireUserCapacity } from "#/core/license/capacity";
import { getOrCreateDefaultPlan } from "#/domain/planos/lib/get-or-create-default-plan";
import { registerMemberSchema } from "../schemas/member";

/**
 * Resolve o `referredBy` (código, não FK — ver `user.ts`) a ser gravado.
 * Código informado (manual ou via `?ref=`) precisa existir; sem código
 * nenhum, todo cadastro cai por padrão sob o Owner da instalação — nunca fica
 * órfão de rede, sem exceção.
 */
async function resolveReferredBy(
	inputCode?: string,
): Promise<string | undefined> {
	const code = inputCode?.trim().toUpperCase();

	if (code) {
		const [referrer] = await db
			.select({ id: schema.user.id })
			.from(schema.user)
			.where(eq(schema.user.referralCode, code))
			.limit(1);

		if (!referrer) {
			throw new Error("Código de indicação inválido.");
		}
		return code;
	}

	return getOwnerReferralCode();
}

/**
 * `cpf`/`cnpj` são `unique` no schema (`auth.ts`) — sem checar antes,
 * `auth.api.signUpEmail` já cria a conta e só o `db.update` seguinte falha na
 * constraint, deixando um usuário fantasma (login válido, resto dos campos
 * null) sem terminar o cadastro nem poder tentar de novo com o mesmo e-mail.
 */
async function assertDocumentsAvailable(
	cpf: string,
	cnpj: string,
): Promise<void> {
	const [existing] = await db
		.select({ cpf: schema.user.cpf, cnpj: schema.user.cnpj })
		.from(schema.user)
		.where(or(eq(schema.user.cpf, cpf), eq(schema.user.cnpj, cnpj)))
		.limit(1);

	if (existing?.cpf === cpf) {
		throw new Error("CPF já cadastrado.");
	}
	if (existing?.cnpj === cnpj) {
		throw new Error("CNPJ já cadastrado.");
	}
}

/**
 * Cadastro público de member (seção 4/5.7). Roda `auth.api.signUpEmail` do
 * lado do servidor (não `authClient` do client) para poder checar
 * `requireUserCapacity()` e validar o código de indicação e os documentos
 * *antes* de criar a conta — por isso não faz login automático depois, o
 * client redireciona para `/login`.
 */
export const registerMember = createServerFn({ method: "POST" })
	.validator(registerMemberSchema)
	.handler(async ({ data }) => {
		await requireUserCapacity();
		await assertDocumentsAvailable(data.cpf, data.cnpj);

		const referredBy = await resolveReferredBy(data.referredBy);

		const signUpResult = await auth.api.signUpEmail({
			body: {
				email: data.email,
				password: data.password,
				name: data.name,
			},
		});

		if (!signUpResult?.user) {
			throw new Error("Falha ao criar a conta.");
		}

		await db
			.update(schema.user)
			.set({
				phone: data.phone || undefined,
				cpf: data.cpf || undefined,
				cnpj: data.cnpj || undefined,
				street: data.street || undefined,
				number: data.number || undefined,
				complement: data.complement || undefined,
				neighborhood: data.neighborhood || undefined,
				city: data.city || undefined,
				cep: data.cep || undefined,
				referredBy,
			})
			.where(eq(schema.user.id, signUpResult.user.id));

		// Toda conta nova ganha uma subscription no plano padrão (seção 5.8) —
		// acesso liberado (status "active", sem período/data de vencimento) até
		// o member escolher migrar pra um plano pago em /configuracoes, quando
		// então começa o trial de verdade (ver `start-trial-subscription.ts`).
		const defaultPlan = await getOrCreateDefaultPlan();

		await db.insert(schema.subscription).values({
			userId: signUpResult.user.id,
			planId: defaultPlan.id,
			status: "active",
		});

		return { success: true as const };
	});
