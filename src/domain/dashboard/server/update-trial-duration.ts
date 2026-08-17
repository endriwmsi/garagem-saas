import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { updateTrialDurationSchema } from "../schemas/instance-settings";

export const updateTrialDuration = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("configuracoes:manage")])
	.validator(updateTrialDurationSchema)
	.handler(async ({ data }) => {
		const [row] = await db
			.select({ id: schema.instanceSettings.id })
			.from(schema.instanceSettings)
			.limit(1);

		// Singleton normalmente já existe (criado no wizard `/setup`), mas
		// instalações antigas podem não ter a linha — cria na hora em vez de
		// falhar, já que esta tela é o único jeito de configurar o trial.
		if (!row) {
			const [settings] = await db
				.insert(schema.instanceSettings)
				.values({ trialDurationDays: data.trialDurationDays })
				.returning();
			return settings;
		}

		const [settings] = await db
			.update(schema.instanceSettings)
			.set({ trialDurationDays: data.trialDurationDays })
			.where(eq(schema.instanceSettings.id, row.id))
			.returning();

		return settings;
	});
