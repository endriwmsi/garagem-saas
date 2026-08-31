import { describe, expect, it } from "vitest";
import {
	forgotPasswordSchema,
	loginSchema,
	resetPasswordSchema,
	verifyEmailSchema,
	verifyEmailSearchSchema,
} from "#/domain/auth/schemas/auth";

describe("loginSchema", () => {
	it("aceita e-mail e senha válidos", () => {
		const result = loginSchema.safeParse({
			identifier: "user@example.com",
			password: "qualquer",
		});
		expect(result.success).toBe(true);
	});

	it("aceita username e senha válidos", () => {
		const result = loginSchema.safeParse({
			identifier: "joao.mecanico",
			password: "qualquer",
		});
		expect(result.success).toBe(true);
	});

	it("rejeita identifier vazio", () => {
		const result = loginSchema.safeParse({
			identifier: "",
			password: "qualquer",
		});
		expect(result.success).toBe(false);
	});

	it("rejeita senha vazia", () => {
		const result = loginSchema.safeParse({
			identifier: "user@example.com",
			password: "",
		});
		expect(result.success).toBe(false);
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
