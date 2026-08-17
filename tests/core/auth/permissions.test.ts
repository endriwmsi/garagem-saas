import { describe, expect, it } from "vitest";
import { hasPermission } from "#/core/auth/permissions";

describe("hasPermission", () => {
	it("permite quando role tem a ação no recurso", () => {
		expect(hasPermission({ envios: ["read", "process"] }, "envios:read")).toBe(
			true,
		);
	});

	it("nega quando role não tem a ação no recurso", () => {
		expect(hasPermission({ envios: ["read"] }, "envios:delete")).toBe(false);
	});

	it("nega quando role não tem o recurso listado", () => {
		expect(hasPermission({ envios: ["read"] }, "usuarios:ban")).toBe(false);
	});

	it("nega quando rolePermissions é null ou undefined", () => {
		expect(hasPermission(null, "envios:read")).toBe(false);
		expect(hasPermission(undefined, "envios:read")).toBe(false);
	});
});
