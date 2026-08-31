import { createServerFn } from "@tanstack/react-start";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { moverParaEstagio } from "../lib/mover-estagio";
import { updateEstagioSchema } from "../schemas/ordem-servico";

export const updateEstagio = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("ordens_servico:update")])
	.validator(updateEstagioSchema)
	.handler(async ({ data }) => {
		return moverParaEstagio(data.id, data.estagioId);
	});
