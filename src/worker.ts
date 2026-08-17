import handler, { createServerEntry } from "@tanstack/react-start/server-entry";
import { runDailyCrons } from "#/domain/crons/run-daily-crons";

// Entry customizado do Worker (seção 9): estende o handler padrão do
// TanStack Start — que só resolve `fetch` — com o `scheduled()` dos crons
// diários. `createServerEntry` devolve um objeto "espalhável"; é assim que
// o próprio TanStack documenta acrescentar handlers do Workers runtime
// (scheduled, queue, etc.) sem duplicar o bootstrap do SSR.
const serverEntry = createServerEntry({
	async fetch(...args) {
		return await handler.fetch(...args);
	},
});

export default {
	...serverEntry,
	// `fetch` do TanStack Start não bate estruturalmente com a assinatura
	// `(request, env, ctx)` do Workers runtime (o segundo parâmetro dele é
	// `opts` do próprio framework, não o binding `env`) — é só uma
	// divergência de tipos, o padrão de estender `createServerEntry()` com
	// handlers do Workers é o documentado pelo próprio TanStack Start.
	async scheduled(
		_controller: ScheduledController,
		_env: Env,
		ctx: ExecutionContext,
	) {
		ctx.waitUntil(runDailyCrons());
	},
};
