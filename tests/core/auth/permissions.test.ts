import { describe, expect, it } from "vitest";
import { hasPermission } from "#/core/auth/permissions";

describe("hasPermission", () => {
	it("permite quando role tem a ação no recurso", () => {
		expect(
			hasPermission({ servicos: ["read", "create"] }, "servicos:read"),
		).toBe(true);
	});

	it("nega quando role não tem a ação no recurso", () => {
		expect(hasPermission({ servicos: ["read"] }, "servicos:delete")).toBe(
			false,
		);
	});

	it("nega quando role não tem o recurso listado", () => {
		expect(hasPermission({ servicos: ["read"] }, "clientes:delete")).toBe(
			false,
		);
	});

	it("nega quando rolePermissions é null ou undefined", () => {
		expect(hasPermission(null, "servicos:read")).toBe(false);
		expect(hasPermission(undefined, "servicos:read")).toBe(false);
	});
});
