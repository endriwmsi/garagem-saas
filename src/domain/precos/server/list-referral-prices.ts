import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "#/core/auth/middleware";
import { listNetworkPricesSchema } from "../schemas/preco";
import { getReferralPrices } from "./get-referral-prices";

export const listReferralPrices = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.validator(listNetworkPricesSchema)
	.handler(async ({ data, context }) => {
		if (context.user.accountType !== "member") {
			throw new Error("Apenas members têm indicados.");
		}

		return getReferralPrices(
			context.user.id,
			context.user.referralCode,
			data.serviceId,
		);
	});
