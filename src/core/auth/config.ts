import { APIError, betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { emailOTP } from "better-auth/plugins";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { eq } from "drizzle-orm";
import { db, schema } from "#/core/db";
import {
	emailVerificationOtpEmail,
	resetPasswordEmail,
} from "#/shared/lib/email-templates";
import { sendEmail } from "#/shared/lib/resend";
import { generateReferralCode } from "./referral-code";

export const auth = betterAuth({
	database: drizzleAdapter(db, {
		provider: "pg",
		schema,
		// O driver HTTP da Neon não sustenta transação multi-statement — cada
		// operação do adapter roda sequencialmente. Ver 9.1.
		transaction: false,
	}),

	// Toda criação de sessão (login ou cadastro) atualiza `lastLoginAt` e
	// reinicia o relógio de inatividade (seção 5.9) — apaga os avisos do
	// ciclo encerrado para o próximo ciclo, se vier a ocorrer, gerar avisos
	// de novo.
	databaseHooks: {
		session: {
			create: {
				// Bloqueia a criação da sessão (login) enquanto o cadastro não foi
				// aprovado por um seat (seção 5.1). Roda depois da senha já ter
				// sido validada pelo Better Auth, então não abre brecha de
				// enumeração de e-mail. `autoSignIn: false` abaixo garante que o
				// cadastro público (`register-member.ts`) nunca passa por aqui
				// antes da aprovação.
				before: async (session) => {
					const [user] = await db
						.select({ approved: schema.user.approved })
						.from(schema.user)
						.where(eq(schema.user.id, session.userId))
						.limit(1);

					if (user && !user.approved) {
						throw new APIError("FORBIDDEN", {
							message:
								"Sua conta ainda não foi aprovada. Aguarde a aprovação de um administrador.",
						});
					}
				},
				after: async (session) => {
					await db
						.update(schema.user)
						.set({ lastLoginAt: new Date() })
						.where(eq(schema.user.id, session.userId));
					await db
						.delete(schema.inactivityNotice)
						.where(eq(schema.inactivityNotice.userId, session.userId));
				},
			},
		},
	},

	advanced: {
		database: {
			// IDs são UUID v7 gerados no client (Drizzle $defaultFn), não pelo
			// Better Auth — ver convenção de IDs na seção 2 da especificação.
			generateId: false,
		},
	},

	emailAndPassword: {
		enabled: true,
		// Cadastro público nunca loga automaticamente (seção 4/5.7) — member
		// fica pendente até aprovação de um seat; `register-member.ts` já conta
		// com isso pra redirecionar pra `/cadastro-completo` em vez do
		// dashboard. Também evita que o hook de aprovação acima quebre o
		// cadastro em si (toda conta nova nasce com `approved: false`).
		autoSignIn: false,
		sendResetPassword: async ({ user, url }) => {
			await sendEmail({ to: user.email, ...resetPasswordEmail({ url }) });
		},
		// Segunda trava (a primeira é a tela `/verify-email`, obrigatória logo
		// após o cadastro): mesmo que o usuário chegue a burlar a UI, o login
		// por e-mail/senha recusa com EMAIL_NOT_VERIFIED enquanto
		// `emailVerified` não for true.
		requireEmailVerification: true,
	},

	session: {
		cookieCache: {
			enabled: true,
			// Curto de propósito (seção 9.2): banimento, troca de role ou
			// suspensão de comissões precisam refletir rápido, sem esperar o
			// invalidate explícito de sessão cobrir todos os casos.
			maxAge: 90,
		},
	},

	user: {
		additionalFields: {
			// Dados cadastrais (seção 5.1) — preenchidos pelo próprio usuário.
			phone: { type: "string", required: false },
			cpf: { type: "string", required: false },
			cnpj: { type: "string", required: false },
			street: { type: "string", required: false },
			number: { type: "string", required: false },
			complement: { type: "string", required: false },
			neighborhood: { type: "string", required: false },
			city: { type: "string", required: false },
			uf: { type: "string", required: false },
			cep: { type: "string", required: false },

			// Conta e RBAC — nunca definidos pelo próprio usuário no signup.
			accountType: {
				type: "string",
				required: true,
				input: false,
				defaultValue: "member",
			},
			roleId: { type: "string", required: false, input: false },
			isOwner: {
				type: "boolean",
				required: true,
				input: false,
				defaultValue: false,
			},
			approved: {
				type: "boolean",
				required: true,
				input: false,
				defaultValue: false,
			},

			// Moderação — só alterados por ação administrativa.
			banned: {
				type: "boolean",
				required: true,
				input: false,
				defaultValue: false,
			},
			banReason: { type: "string", required: false, input: false },
			banExpires: { type: "date", required: false, input: false },

			// Rede de indicação (seção 5.7) — referralCode é gerado no signup;
			// referredBy é o único campo de rede que o próprio usuário informa
			// (o código de quem o indicou).
			referralCode: {
				type: "string",
				required: true,
				input: false,
				defaultValue: () => generateReferralCode(),
			},

			referredBy: { type: "string", required: false },
			commissionsSuspended: {
				type: "boolean",
				required: true,
				input: false,
				defaultValue: false,
			},
			pixKey: { type: "string", required: false },

			lastLoginAt: { type: "date", required: false, input: false },
			lastSeenChangelogAt: { type: "date", required: false, input: false },
		},
	},

	plugins: [
		// Confirmação de e-mail por código OTP (tela `/verify-email`).
		// `sendVerificationOnSignUp` dispara o envio automaticamente logo após
		// `auth.api.signUpEmail` (usado em `register-member.ts`) — o cadastro só
		// fica utilizável (login libera com `requireEmailVerification` acima)
		// depois que o dono do e-mail confirma o código.
		emailOTP({
			sendVerificationOnSignUp: true,
			async sendVerificationOTP({ email, otp, type }) {
				if (type !== "email-verification") {
					throw new Error(`Tipo de OTP não implementado: ${type}`);
				}
				await sendEmail({ to: email, ...emailVerificationOtpEmail({ otp }) });
			},
		}),
		tanstackStartCookies(),
	],
});
