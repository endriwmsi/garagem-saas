import { APIError, betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { emailOTP, username } from "better-auth/plugins";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { eq } from "drizzle-orm";
import { db, schema } from "#/core/db";
import {
	emailVerificationOtpEmail,
	resetPasswordEmail,
} from "#/shared/lib/email-templates";
import { sendEmail } from "#/shared/lib/resend";

export const auth = betterAuth({
	database: drizzleAdapter(db, {
		provider: "pg",
		schema,
		// O driver HTTP da Neon não sustenta transação multi-statement — cada
		// operação do adapter roda sequencialmente. Ver 9.1.
		transaction: false,
	}),

	// Toda criação de sessão (login ou cadastro) atualiza `lastLoginAt`.
	databaseHooks: {
		session: {
			create: {
				// Bloqueia a criação da sessão (login) enquanto a conta não foi
				// aprovada. Roda depois da senha já ter sido validada pelo Better
				// Auth, então não abre brecha de enumeração de e-mail. Hoje só
				// existe o fluxo de convite de equipe (`accept-invitation.ts`), que
				// já cria a conta com `approved: true` — esta trava fica como
				// segunda linha de defesa, sem custo de manter.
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
		// Sem login automático após `signUpEmail` — evita que o hook de
		// aprovação acima quebre a própria criação da conta antes da
		// verificação de e-mail acontecer (ver `accept-invitation.ts`).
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
			// Curto de propósito: banimento ou troca de role precisam refletir
			// rápido, sem esperar o invalidate explícito de sessão cobrir todos
			// os casos.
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

			lastLoginAt: { type: "date", required: false, input: false },
			lastSeenChangelogAt: { type: "date", required: false, input: false },
		},
	},

	plugins: [
		// Confirmação de e-mail por código OTP (tela `/verify-email`).
		// `sendVerificationOnSignUp` dispara o envio automaticamente logo após
		// `auth.api.signUpEmail` (usado em `accept-invitation.ts`, quando um
		// convite de equipe é aceito) — o login só libera (seção
		// `requireEmailVerification` acima) depois que o dono do e-mail
		// confirma o código.
		emailOTP({
			sendVerificationOnSignUp: true,
			async sendVerificationOTP({ email, otp, type }) {
				if (type !== "email-verification") {
					throw new Error(`Tipo de OTP não implementado: ${type}`);
				}
				await sendEmail({ to: email, ...emailVerificationOtpEmail({ otp }) });
			},
		}),
		// Login alternativo por username, além de e-mail/senha — `/login`
		// decide qual endpoint chamar conforme o formato do que foi digitado.
		username(),
		tanstackStartCookies(),
	],
});
