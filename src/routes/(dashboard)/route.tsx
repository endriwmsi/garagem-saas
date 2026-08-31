import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { getSession } from "#/core/auth/get-session";
import { NotificationsStack } from "#/domain/notificacoes/components/notifications-stack";
import { AppSidebar } from "#/shared/components/layout/app-sidebar";
import { MobileDock } from "#/shared/components/layout/mobile-dock";
import { SiteHeader } from "#/shared/components/layout/site-header";
import { SidebarInset, SidebarProvider } from "#/shared/components/ui/sidebar";

// Guarda de sessão do layout autenticado (seção 2) — só cobre "está logado?".
// Falta de permissão é tratada rota a rota (redirect simples pra
// `/dashboard`), não aqui. Sem gate de assinatura/licença — removido junto
// com o domínio de assinaturas.
export const Route = createFileRoute("/(dashboard)")({
	beforeLoad: async ({ location }) => {
		const session = await getSession();

		if (!session) {
			throw redirect({
				to: "/login",
				search: { redirect: location.href },
			});
		}

		return { user: session.user };
	},
	component: DashboardLayout,
});

function DashboardLayout() {
	const { user } = Route.useRouteContext();

	return (
		<SidebarProvider>
			<div className="print:hidden">
				<AppSidebar user={user} />
			</div>
			<SidebarInset className="print:m-0 print:shadow-none">
				<motion.div
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					transition={{ duration: 0.8, ease: "easeInOut" }}
				>
					<div className="print:hidden">
						<SiteHeader user={user} />
						<NotificationsStack userId={user.id} />
					</div>

					<div className="relative flex-1 overflow-hidden pb-28 md:pb-0 print:overflow-visible print:pb-0">
						<motion.div
							initial={{ opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.3, ease: "easeInOut" }}
							className="h-full overflow-auto print:h-auto print:overflow-visible"
						>
							<div className="@container/main flex flex-1 flex-col gap-2 h-full">
								<div className="flex flex-col">
									<Outlet />
								</div>
							</div>
						</motion.div>
					</div>
				</motion.div>
			</SidebarInset>

			<div className="print:hidden">
				<MobileDock />
			</div>
		</SidebarProvider>
	);
}
