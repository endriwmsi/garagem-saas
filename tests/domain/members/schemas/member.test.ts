import { describe, expect, it } from "vitest";
import { registerMemberSchema } from "#/domain/members/schemas/member";

const validInput = {
	name: "Fulano da Silva",
	email: "fulano@example.com",
	password: "12345678",
	phone: "11999999999",
	cpf: "12345678901",
	cnpj: "12345678901234",
	street: "Rua A",
	number: "100",
	neighborhood: "Centro",
	city: "São Paulo",
	cep: "01001000",
};

describe("registerMemberSchema (validação server-side do cadastro)", () => {
	it("aceita payload completo válido", () => {
		expect(registerMemberSchema.safeParse(validInput).success).toBe(true);
	});

	it("aceita sem complement e sem referredBy (opcionais)", () => {
		expect(registerMemberSchema.safeParse(validInput).success).toBe(true);
	});

	it("rejeita e-mail inválido", () => {
		expect(
			registerMemberSchema.safeParse({ ...validInput, email: "invalido" })
				.success,
		).toBe(false);
	});

	it("rejeita senha menor que 8 caracteres", () => {
		expect(
			registerMemberSchema.safeParse({ ...validInput, password: "1234567" })
				.success,
		).toBe(false);
	});

	it("rejeita CPF com tamanho diferente de 11", () => {
		expect(
			registerMemberSchema.safeParse({ ...validInput, cpf: "123" }).success,
		).toBe(false);
	});

	it("rejeita CNPJ com tamanho diferente de 14", () => {
		expect(
			registerMemberSchema.safeParse({ ...validInput, cnpj: "123" }).success,
		).toBe(false);
	});

	it("rejeita CEP com tamanho diferente de 8", () => {
		expect(
			registerMemberSchema.safeParse({ ...validInput, cep: "123" }).success,
		).toBe(false);
	});

	it("rejeita telefone vazio", () => {
		expect(
			registerMemberSchema.safeParse({ ...validInput, phone: "" }).success,
		).toBe(false);
	});

	it("rejeita nome menor que 2 caracteres", () => {
		expect(
			registerMemberSchema.safeParse({ ...validInput, name: "F" }).success,
		).toBe(false);
	});

	it("não exige confirmPassword (diferente do schema de UI)", () => {
		const result = registerMemberSchema.safeParse(validInput);
		expect(result.success).toBe(true);
	});
});
