import type { ColumnDef } from "@tanstack/react-table";
import { Copy, Eye } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from "#/shared/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "#/shared/components/ui/dropdown-menu";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/shared/components/ui/select";
import { formatDocumento } from "#/shared/lib/utils";
import type { getEnvio } from "../server/get-envio";

export type EnvioCustomer = Awaited<
	ReturnType<typeof getEnvio>
>["customers"][number];

export const CUSTOMER_STATUS_OPTIONS = [
	{ value: "aguardando", label: "Aguardando" },
	{ value: "em_analise", label: "Em análise" },
	{ value: "aprovado", label: "Aprovado" },
	{ value: "reprovado", label: "Reprovado" },
	{ value: "baixas_iniciadas", label: "Baixas iniciadas" },
	{ value: "baixas_completas", label: "Baixas completas" },
	{ value: "baixas_negadas", label: "Baixas negadas" },
	{ value: "entrar_em_contato", label: "Entrar em contato" },
] as const;

const CUSTOMER_STATUS_LABEL: Record<string, string> = Object.fromEntries(
	CUSTOMER_STATUS_OPTIONS.map((option) => [option.value, option.label]),
);

const SUBMISSION_STATUS_LABEL: Record<string, string> = {
	aguardando_preenchimento: "Aguardando preenchimento",
	preenchido: "Preenchido",
	documentos_enviados: "Documentos enviados",
};

function copyPublicLink(token: string) {
	const url = `${window.location.origin}/preenchimento/${token}`;
	navigator.clipboard.writeText(url);
	toast.success("Link copiado.");
}

function CustomerDetailsDialog({
	customer,
	open,
	onOpenChange,
}: {
	customer: EnvioCustomer;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
				<DialogHeader>
					<DialogTitle>{customer.nome ?? "Cliente"}</DialogTitle>
				</DialogHeader>

				<div className="space-y-4 text-sm">
					<div>
						<p className="text-muted-foreground">Documento</p>
						<p>
							{customer.documento ? formatDocumento(customer.documento) : "—"}
						</p>
					</div>

					{customer.fieldValues.length > 0 && (
						<div className="space-y-2">
							<p className="font-medium">Dados enviados</p>
							<div className="space-y-1 rounded-md border p-3">
								{customer.fieldValues.map((field) => (
									<div key={field.label} className="flex justify-between gap-4">
										<span className="text-muted-foreground">{field.label}</span>
										<span>{field.value || "—"}</span>
									</div>
								))}
							</div>
						</div>
					)}

					{customer.publicSubmissionToken && (
						<div className="space-y-2">
							<p className="font-medium">Preenchimento público</p>
							<Badge variant="outline">
								{customer.submissionStatus
									? (SUBMISSION_STATUS_LABEL[customer.submissionStatus] ??
										customer.submissionStatus)
									: "—"}
							</Badge>
						</div>
					)}

					{customer.signedDocumentUrl && (
						<div className="space-y-2">
							<div className="flex items-center justify-between">
								<p className="font-medium">Documento assinado</p>
								<a
									href={customer.signedDocumentUrl}
									target="_blank"
									rel="noreferrer"
									className="text-xs underline"
								>
									Abrir em nova aba
								</a>
							</div>
							{/* PDF final (arquivo definido pelo seat + assinatura do cliente
							já coladas) — não precisa mais exibir a assinatura solta, ela já
							está dentro deste documento (seção 5.6-bis). */}
							<iframe
								src={customer.signedDocumentUrl}
								title={`Documento assinado de ${customer.nome ?? "cliente"}`}
								className="h-96 w-full rounded-md border"
							/>
							{customer.signedAt && (
								<p className="text-xs text-muted-foreground">
									Assinado em {customer.signedAt.toLocaleString("pt-BR")}
								</p>
							)}
						</div>
					)}

					{customer.documents.length > 0 && (
						<div className="space-y-2">
							<p className="font-medium">Documentos anexados</p>
							<ul className="space-y-1 rounded-md border p-3">
								{customer.documents.map((document) => (
									<li
										key={document.id}
										className="flex items-center justify-between gap-2"
									>
										<span className="truncate">{document.name}</span>
										<a
											href={document.url}
											target="_blank"
											rel="noreferrer"
											className="shrink-0 text-xs underline"
										>
											Abrir
										</a>
									</li>
								))}
							</ul>
						</div>
					)}

					{customer.observacao && (
						<div>
							<p className="text-muted-foreground">Observação</p>
							<p>{customer.observacao}</p>
						</div>
					)}
				</div>
			</DialogContent>
		</Dialog>
	);
}

function CustomerActionsCell({ customer }: { customer: EnvioCustomer }) {
	const [detailsOpen, setDetailsOpen] = useState(false);
	const token = customer.publicSubmissionToken;

	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button
						variant="ghost"
						size="icon"
						className="size-8 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
					>
						<Eye className="size-4" />
						<span className="sr-only">Ver detalhes</span>
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end">
					<DropdownMenuItem onSelect={() => setDetailsOpen(true)}>
						<Eye className="size-4" />
						Ver detalhes
					</DropdownMenuItem>
					{token && (
						<DropdownMenuItem onSelect={() => copyPublicLink(token)}>
							<Copy className="size-4" />
							Copiar link público
						</DropdownMenuItem>
					)}
				</DropdownMenuContent>
			</DropdownMenu>

			<CustomerDetailsDialog
				customer={customer}
				open={detailsOpen}
				onOpenChange={setDetailsOpen}
			/>
		</>
	);
}

export function getEnvioCustomerColumns(options: {
	isSeat: boolean;
	onStatusChange: (customerId: string, status: string) => void;
}): ColumnDef<EnvioCustomer>[] {
	return [
		{
			accessorKey: "nome",
			header: "Nome",
			cell: ({ row }) => row.original.nome ?? "—",
		},
		{
			accessorKey: "documento",
			header: "Documento",
			cell: ({ row }) => {
				const documento = row.original.documento;
				return documento ? (
					<span className="tabular-nums">{formatDocumento(documento)}</span>
				) : (
					"—"
				);
			},
		},
		{
			id: "assinatura",
			header: "Assinatura",
			cell: ({ row }) =>
				row.original.signatureUrl ? (
					<Badge variant="secondary">Assinado</Badge>
				) : (
					<span className="text-muted-foreground">—</span>
				),
		},
		{
			id: "status",
			header: "Status",
			cell: ({ row }) => {
				const customer = row.original;
				if (!options.isSeat) {
					return CUSTOMER_STATUS_LABEL[customer.status] ?? customer.status;
				}
				return (
					<Select
						value={customer.status}
						onValueChange={(value) =>
							options.onStatusChange(customer.id, value)
						}
					>
						<SelectTrigger className="w-48">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{CUSTOMER_STATUS_OPTIONS.map((option) => (
								<SelectItem key={option.value} value={option.value}>
									{option.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				);
			},
		},
		{
			id: "documents",
			header: "Documentos",
			cell: ({ row }) => {
				const count = row.original.documents.length;
				return count > 0 ? (
					<Badge variant="secondary">{count}</Badge>
				) : (
					<span className="text-muted-foreground">—</span>
				);
			},
		},
		{
			id: "actions",
			header: "",
			cell: ({ row }) => (
				<div className="flex justify-end">
					<CustomerActionsCell customer={row.original} />
				</div>
			),
		},
	];
}
