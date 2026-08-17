import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getLicenseStatus } from "#/core/license/server/get-license-status";

// Guarda da área administrativa (seção 2): só accountType === "seat" entra.
// Licença fora do período de graça também bloqueia mutações administrativas.
// A navegação para essas rotas vive no sidebar (NavMain), não mais num
// <nav> duplicado aqui dentro.
export const Route = createFileRoute("/(dashboard)/(admin)")({
	beforeLoad: async ({ context }) => {
		if (context.user.accountType !== "seat") {
			throw redirect({ to: "/dashboard" });
		}

		const license = await getLicenseStatus();
		if (license?.expired) {
			throw redirect({ to: "/dashboard" });
		}
	},
	component: AdminLayout,
});

// Cada página usa `PageContainer` (padding/max-width padrão) por conta
// própria, não mais este layout — assim admin e não-admin ficam consistentes.
function AdminLayout() {
	return <Outlet />;
}
