import { describe, expect, it } from "vitest";
import {
	forgotPasswordSchema,
	loginSchema,
	registerSchema,
	resetPasswordSchema,
	verifyEmailSchema,
	verifyEmailSearchSchema,
} from "#/domain/auth/schemas/auth";

describe("loginSchema", () => {
	it("aceita e-mail e senha válidos", () => {
		const result = loginSchema.safeParse({
			email: "user@example.com",
			password: "qualquer",
		});
		expect(result.success).toBe(true);
	});

	it("rejeita e-mail inválido", () => {
		const result = loginSchema.safeParse({
			email: "não-é-email",
			password: "qualquer",
		});
		expect(result.success).toBe(false);
	});

	it("rejeita senha vazia", () => {
		const result = loginSchema.safeParse({
			email: "user@example.com",
			password: "",
		});
		expect(result.success).toBe(false);
	});
});

const validRegisterInput = {
	name: "Fulano da Silva",
	email: "fulano@example.com",
	password: "12345678",
	confirmPassword: "12345678",
	phone: "11999999999",
	cpf: "12345678901",
	cnpj: "12345678901234",
	street: "Rua A",
	number: "100",
	neighborhood: "Centro",
	city: "São Paulo",
	cep: "01001000",
};

describe("registerSchema", () => {
	it("aceita cadastro completo válido", () => {
		const result = registerSchema.safeParse(validRegisterInput);
		expect(result.success).toBe(true);
	});

	it("rejeita quando senhas não coincidem, apontando o erro em confirmPassword", () => {
		const result = registerSchema.safeParse({
			...validRegisterInput,
			confirmPassword: "outra-senha",
		});
		expect(result.success).toBe(false);
		if (!result.success) {
			expect(result.error.issues[0]?.path).toEqual(["confirmPassword"]);
		}
	});

	it("rejeita senha menor que 8 caracteres", () => {
		const result = registerSchema.safeParse({
			...validRegisterInput,
			password: "1234567",
			confirmPassword: "1234567",
		});
		expect(result.success).toBe(false);
	});

	it("rejeita nome menor que 2 caracteres", () => {
		const result = registerSchema.safeParse({
			...validRegisterInput,
			name: "F",
		});
		expect(result.success).toBe(false);
	});

	it("rejeita e-mail inválido", () => {
		const result = registerSchema.safeParse({
			...validRegisterInput,
			email: "invalido",
		});
		expect(result.success).toBe(false);
	});

	it("rejeita CPF com tamanho diferente de 11", () => {
		const result = registerSchema.safeParse({
			...validRegisterInput,
			cpf: "123",
		});
		expect(result.success).toBe(false);
	});

	it("rejeita CNPJ com tamanho diferente de 14", () => {
		const result = registerSchema.safeParse({
			...validRegisterInput,
			cnpj: "123",
		});
		expect(result.success).toBe(false);
	});

	it("rejeita CEP com tamanho diferente de 8", () => {
		const result = registerSchema.safeParse({
			...validRegisterInput,
			cep: "123",
		});
		expect(result.success).toBe(false);
	});

	it("aceita sem complement e sem referredBy (campos opcionais)", () => {
		const { complement, referredBy, ...rest } = validRegisterInput as Record<
			string,
			unknown
		>;
		const result = registerSchema.safeParse(rest);
		expect(result.success).toBe(true);
	});
});

describe("forgotPasswordSchema", () => {
	it("aceita e-mail válido", () => {
		expect(
			forgotPasswordSchema.safeParse({ email: "user@example.com" }).success,
		).toBe(true);
	});

	it("rejeita e-mail inválido", () => {
		expect(forgotPasswordSchema.safeParse({ email: "abc" }).success).toBe(
			false,
		);
	});
});

describe("resetPasswordSchema", () => {
	it("aceita quando as duas senhas coincidem", () => {
		const result = resetPasswordSchema.safeParse({
			newPassword: "12345678",
			confirmPassword: "12345678",
		});
		expect(result.success).toBe(true);
	});

	it("rejeita quando as senhas não coincidem, apontando confirmPassword", () => {
		const result = resetPasswordSchema.safeParse({
			newPassword: "12345678",
			confirmPassword: "87654321",
		});
		expect(result.success).toBe(false);
		if (!result.success) {
			expect(result.error.issues[0]?.path).toEqual(["confirmPassword"]);
		}
	});

	it("rejeita nova senha menor que 8 caracteres", () => {
		const result = resetPasswordSchema.safeParse({
			newPassword: "123",
			confirmPassword: "123",
		});
		expect(result.success).toBe(false);
	});
});

describe("verifyEmailSchema", () => {
	it("aceita código com exatamente 6 dígitos", () => {
		expect(verifyEmailSchema.safeParse({ otp: "123456" }).success).toBe(true);
	});

	it.each([
		"12345",
		"1234567",
		"",
	])("rejeita código com tamanho inválido (%s)", (otp) => {
		expect(verifyEmailSchema.safeParse({ otp }).success).toBe(false);
	});
});

describe("verifyEmailSearchSchema", () => {
	it("usa fallback vazio quando name/email estão ausentes ou em formato inesperado", () => {
		const result = verifyEmailSearchSchema.parse({});
		expect(result).toEqual({ name: "", email: "" });
	});

	it("preserva name/email quando presentes", () => {
		const result = verifyEmailSearchSchema.parse({
			name: "Fulano",
			email: "fulano@example.com",
		});
		expect(result).toEqual({ name: "Fulano", email: "fulano@example.com" });
	});
});
