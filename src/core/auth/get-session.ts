import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { auth } from "./config";

/**
 * Server function usada pelo `beforeLoad` das rotas para resolver a sessão
 * atual (cookie cache do Better Auth, seção 9.2) — sem round-trip ao banco
 * dentro do `maxAge`.
 */
export const getSession = createServerFn({ method: "GET" }).handler(
	async () => {
		const request = getRequest();
		return auth.api.getSession({ headers: request.headers });
	},
);
