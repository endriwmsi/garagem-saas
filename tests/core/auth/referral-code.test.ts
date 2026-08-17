import { describe, expect, it, vi } from "vitest";
import { generateReferralCode } from "#/core/auth/referral-code";

describe("generateReferralCode", () => {
	it("gera código com exatamente 4 caracteres", () => {
		expect(generateReferralCode()).toHaveLength(4);
	});

	it("usa só caracteres do alfabeto sem ambiguidade visual (sem 0/O/1/I)", () => {
		for (let i = 0; i < 200; i++) {
			expect(generateReferralCode()).toMatch(/^[A-HJ-NP-Z2-9]{4}$/);
		}
	});

	it("nunca inclui 0, O, 1 ou I", () => {
		for (let i = 0; i < 200; i++) {
			const code = generateReferralCode();
			expect(code).not.toMatch(/[0O1I]/);
		}
	});

	it("é determinístico quando Math.random é controlado (primeiro char do alfabeto)", () => {
		vi.spyOn(Math, "random").mockReturnValue(0);
		expect(generateReferralCode()).toBe("AAAA");
		vi.restoreAllMocks();
	});

	it("é determinístico quando Math.random é controlado (último char do alfabeto)", () => {
		vi.spyOn(Math, "random").mockReturnValue(0.999999);
		expect(generateReferralCode()).toBe("9999");
		vi.restoreAllMocks();
	});
});
