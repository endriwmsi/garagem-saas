import { defineConfig } from "vite";

// Build totalmente separado da pipeline principal (sem `cloudflare()`,
// `tanstackStart()` etc.) — de propósito: é isso que evita o bug do
// `@serwist/vite` (não builda `sw.js` em produção do TanStack Start, Vite 6+
// Environment API incompatível — serwist/serwist#300, TanStack/router#4988).
// Roda como script extra depois do `vite build` principal.
export default defineConfig({
	// Sem isso, `process.env.NODE_ENV` do serwist/workbox fica literal no
	// bundle — service worker não tem `process` global, ReferenceError na
	// avaliação do script (banner de dev-mode roda no top-level do módulo).
	define: {
		"process.env.NODE_ENV": JSON.stringify("production"),
	},
	build: {
		outDir: "dist/client",
		emptyOutDir: false,
		lib: {
			entry: "src/sw.ts",
			name: "ServiceWorker",
			formats: ["iife"],
			fileName: () => "sw.js",
		},
		minify: true,
	},
});
