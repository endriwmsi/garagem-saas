import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";

import { tanstackStart } from "@tanstack/react-start/plugin/vite";

import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// `vite build --mode preview` usa wrangler.preview.jsonc (worker separado,
// ver esse arquivo) em vez do wrangler.jsonc de produção.
const config = defineConfig(({ mode }) => ({
	server: {
		allowedHosts: [".ngrok-free.app"],
	},
	resolve: { tsconfigPaths: true },
	plugins: [
		devtools(),
		cloudflare({
			viteEnvironment: { name: "ssr" },
			configPath:
				mode === "preview" ? "wrangler.preview.jsonc" : "wrangler.jsonc",
		}),
		tailwindcss(),
		tanstackStart({
			// Libs client-only (preview de PDF, export/import de planilha, calendário
			// popup) que só rodam dentro de useEffect/handler de browser, mas vazavam
			// pro bundle SSR por import estático — Worker estourava limite de 3 MiB
			// da Cloudflare. `behavior.build: "mock"` faz o import-protection plugin
			// stubar essas libs no bundle server em vez de falhar o build; client
			// build não é afetado (regra só vale pra envType "server").
			importProtection: {
				behavior: { build: "mock" },
				// Default só checa import cujo importador está em src/**; html2canvas/
				// dompurify/canvg vêm de dentro do próprio jspdf (node_modules), então
				// precisam entrar no include pra regra abaixo valer pra eles também.
				include: ["src/**", "node_modules/**"],
				server: {
					specifiers: [
						"pdfjs-dist",
						"pdfjs-dist/**",
						"xlsx",
						"html2canvas",
						"dompurify",
						"canvg",
						"react-day-picker",
					],
				},
			},
		}),
		viteReact(),
	],
}));

export default config;
