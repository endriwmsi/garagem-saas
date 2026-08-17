import { createFileRoute } from "@tanstack/react-router";
import { motion, type Variants } from "framer-motion";
import { useEffect, useState } from "react";
import { useActiveServices } from "#/domain/servicos/hooks/use-services";
import { getEnvioAdminColumns } from "#/domain/solicitacoes/components/envio-admin-columns";
import {
	useDeleteEnvio,
	useEnvios,
	useNotifyEnvioUser,
} from "#/domain/solicitacoes/hooks/use-envios";
import {
	PAYMENT_STATUS_LABELS,
	STATUS_LABELS,
} from "#/domain/solicitacoes/lib/solicitacoes";
import { listEnviosSearchSchema } from "#/domain/solicitacoes/schemas/envio";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Card, CardContent } from "#/shared/components/ui/card";
import { DataTable } from "#/shared/components/ui/data-table";
import { DataTableSkeleton } from "#/shared/components/ui/data-table-skeleton";
import { Input } from "#/shared/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/shared/components/ui/select";
import { useDebouncedValue } from "#/shared/hooks/use-debounce";

// Visão de gestão pra seat: quem enviou, quantos clientes, valor total e
// status de pagamento de cada solicitação — mais as ações de excluir e
// notificar o usuário. A tabela de processamento por cliente (baixa,
// assinatura etc.) continua em /solicitacoes, esta aqui é a visão por
// solicitação.
export const Route = createFileRoute(
	"/(dashboard)/(admin)/gerenciar-solicitacoes/",
)({
	validateSearch: listEnviosSearchSchema,
	head: () => ({
		meta: [
			{ title: "Gerenciar solicitações — Abyo" },
			{
				name: "description",
				content:
					"Pagamento, solicitante e ações administrativas por solicitação.",
			},
		],
	}),
	component: GerenciarSolicitacoesPage,
});

const containerVariants: Variants = {
	hidden: {},
	show: { transition: { staggerChildren: 0.08 } },
};

const itemVariants: Variants = {
	hidden: { opacity: 0, y: 12 },
	show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } },
};

function GerenciarSolicitacoesPage() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const enviosQuery = useEnvios(search);
	const activeServicesQuery = useActiveServices();
	const deleteEnvio = useDeleteEnvio();
	const notifyEnvioUser = useNotifyEnvioUser();
	const [searchInput, setSearchInput] = useState(search.search);
	const debouncedSearch = useDebouncedValue(searchInput, 400);

	useEffect(() => {
		if (debouncedSearch === search.search) return;
		navigate({
			search: (prev) => ({ ...prev, search: debouncedSearch, page: 1 }),
		});
	}, [debouncedSearch, search.search, navigate]);

	const total = enviosQuery.data?.total ?? 0;

	const columns = getEnvioAdminColumns({
		onDelete: async (id) => {
			await deleteEnvio.mutateAsync(id);
		},
		onNotify: async (data) => {
			await notifyEnvioUser.mutateAsync(data);
		},
	});

	return (
		<PageContainer>
			<motion.div initial="hidden" animate="show" variants={itemVariants}>
				<PageHeader
					title="Gerenciar solicitações"
					description="Pagamento, solicitante, quantidade de clientes e ações administrativas por solicitação."
				/>
			</motion.div>

			<motion.div initial="hidden" animate="show" variants={containerVariants}>
				<Card>
					<CardContent className="space-y-4">
						<motion.div
							variants={itemVariants}
							className="flex flex-wrap items-end gap-3"
						>
							<div className="space-y-1 flex flex-col">
								<label htmlFor="envio-search" className="text-sm font-medium">
									Solicitante
								</label>
								<Input
									id="envio-search"
									placeholder="Buscar por nome..."
									value={searchInput}
									onChange={(event) => setSearchInput(event.target.value)}
									className="w-56"
								/>
							</div>

							<div className="space-y-1">
								<span className="text-sm font-medium">Status do envio</span>
								<Select
									value={search.status}
									onValueChange={(value) =>
										navigate({
											search: (prev) => ({
												...prev,
												status: value as typeof search.status,
												page: 1,
											}),
										})
									}
								>
									<SelectTrigger className="w-48">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{Object.entries(STATUS_LABELS).map(([value, label]) => (
											<SelectItem key={value} value={value}>
												{label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>

							<div className="space-y-1">
								<span className="text-sm font-medium">Status do pagamento</span>
								<Select
									value={search.paymentStatus}
									onValueChange={(value) =>
										navigate({
											search: (prev) => ({
												...prev,
												paymentStatus: value as typeof search.paymentStatus,
												page: 1,
											}),
										})
									}
								>
									<SelectTrigger className="w-48">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{Object.entries(PAYMENT_STATUS_LABELS).map(
											([value, label]) => (
												<SelectItem key={value} value={value}>
													{label}
												</SelectItem>
											),
										)}
									</SelectContent>
								</Select>
							</div>

							<div className="space-y-1">
								<span className="text-sm font-medium">Tipo de serviço</span>
								<Select
									value={search.serviceId}
									onValueChange={(value) =>
										navigate({
											search: (prev) => ({
												...prev,
												serviceId: value,
												page: 1,
											}),
										})
									}
								>
									<SelectTrigger className="w-56">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="all">Todos</SelectItem>
										{activeServicesQuery.data?.map((service) => (
											<SelectItem key={service.id} value={service.id}>
												{service.title}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						</motion.div>

						<motion.div variants={itemVariants}>
							{enviosQuery.isLoading ? (
								<DataTableSkeleton columnCount={columns.length} />
							) : (
								<DataTable
									columns={columns}
									data={enviosQuery.data?.envios ?? []}
									emptyMessage="Nenhuma solicitação encontrada."
									pagination={{
										page: search.page,
										pageSize: search.pageSize,
										totalCount: total,
										onPageChange: (page) =>
											navigate({ search: (prev) => ({ ...prev, page }) }),
										onPageSizeChange: (pageSize) =>
											navigate({
												search: (prev) => ({ ...prev, pageSize, page: 1 }),
											}),
									}}
								/>
							)}
						</motion.div>
					</CardContent>
				</Card>
			</motion.div>
		</PageContainer>
	);
}
