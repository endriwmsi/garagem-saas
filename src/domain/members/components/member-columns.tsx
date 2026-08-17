import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "#/shared/components/ui/badge";
import { Checkbox } from "#/shared/components/ui/checkbox";
import { formatCNPJ, formatCPF } from "#/shared/components/ui/document-input";
import { Switch } from "#/shared/components/ui/switch";
import { formatPhoneForDispatch } from "#/shared/lib/phone";
import {
	SUBSCRIPTION_STATUS_BADGE_CLASSES,
	SUBSCRIPTION_STATUS_LABELS,
} from "../lib/members";
import type { listMembers } from "../server/list-members";
import type { MemberActions } from "../types/member";
import { MemberRowActions } from "./member-row-actions";
import { Truncated } from "./truncated";

export type Member = Awaited<ReturnType<typeof listMembers>>["members"][number];

const selectColumn: ColumnDef<Member> = {
	id: "select",
	header: ({ table }) => (
		<Checkbox
			checked={
				table.getIsAllPageRowsSelected() ||
				(table.getIsSomePageRowsSelected() && "indeterminate")
			}
			onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
			aria-label="Selecionar todos"
		/>
	),
	cell: ({ row }) => (
		<Checkbox
			checked={row.getIsSelected()}
			onCheckedChange={(value) => row.toggleSelected(!!value)}
			aria-label="Selecionar usuário"
		/>
	),
};

export function getMemberColumns(actions: MemberActions): ColumnDef<Member>[] {
	return [
		selectColumn,
		{
			accessorKey: "name",
			header: "Nome",
			// Nome e e-mail na mesma coluna, para economizar espaço.
			cell: ({ row }) => (
				<div className="flex flex-col">
					<Truncated value={row.original.name} className="max-w-40" />
					<Truncated
						value={row.original.email}
						className="max-w-45 text-xs text-muted-foreground"
					/>
				</div>
			),
		},
		{
			accessorKey: "phone",
			header: () => <div className="text-center">Telefone</div>,
			cell: ({ row }) => {
				const { phone } = row.original;
				if (!phone) {
					return <div className="text-center text-muted-foreground">—</div>;
				}
				return (
					<div className="text-center">{formatPhoneForDispatch(phone)}</div>
				);
			},
		},
		{
			accessorKey: "cpf",
			header: () => <div className="text-center">CPF</div>,
			cell: ({ row }) => {
				const { cpf } = row.original;
				if (!cpf) {
					return <div className="text-center text-muted-foreground">—</div>;
				}
				return <div className="text-center">{formatCPF(cpf)}</div>;
			},
		},
		{
			accessorKey: "cnpj",
			header: () => <div className="text-center">CNPJ</div>,
			cell: ({ row }) => {
				const { cnpj } = row.original;
				if (!cnpj) {
					return <div className="text-center text-muted-foreground">—</div>;
				}
				return <div className="text-center">{formatCNPJ(cnpj)}</div>;
			},
		},
		{
			id: "status",
			header: () => <div className="text-center">Status</div>,
			cell: ({ row }) => {
				const member = row.original;
				return (
					<div className="flex items-center justify-center gap-2">
						{member.banned ? (
							<Badge variant="destructive">Banido</Badge>
						) : member.approved ? (
							<Badge variant="secondary">Aprovado</Badge>
						) : (
							<Badge variant="outline">Pendente</Badge>
						)}
						<Switch
							checked={member.approved}
							disabled={member.banned}
							className="data-[state=checked]:bg-emerald-500 data-[state=unchecked]:bg-red-500 dark:data-[state=unchecked]:bg-red-500/80"
							onCheckedChange={(checked) => {
								if (checked) {
									actions.onApprove(member.id);
								} else {
									actions.onReject(member.id);
								}
							}}
						/>
					</div>
				);
			},
		},
		{
			id: "plan",
			header: () => <div className="text-center">Plano</div>,
			cell: ({ row }) => {
				const { planName, subscriptionStatus } = row.original;
				if (!planName) {
					return <div className="text-center text-muted-foreground">—</div>;
				}
				return (
					<div className="flex flex-col items-center space-y-1">
						<Truncated
							value={planName}
							className="max-w-35 text-center font-medium"
						/>
						{subscriptionStatus && (
							<Badge
								className={
									SUBSCRIPTION_STATUS_BADGE_CLASSES[subscriptionStatus] ??
									"bg-gray-100 text-gray-700 dark:bg-gray-500/20 dark:text-gray-400"
								}
							>
								{SUBSCRIPTION_STATUS_LABELS[subscriptionStatus] ??
									subscriptionStatus}
							</Badge>
						)}
					</div>
				);
			},
		},
		{
			accessorKey: "subscriptionEndDate",
			header: () => <div className="text-center">Vencimento</div>,
			cell: ({ row }) => (
				<div className="flex items-center justify-center">
					<span>
						{row.original.subscriptionEndDate
							? row.original.subscriptionEndDate.toLocaleDateString("pt-BR")
							: "—"}
					</span>
				</div>
			),
		},
		{
			id: "referredBy",
			header: () => <div className="text-center">Indicado por</div>,
			cell: ({ row }) => {
				const { referrerName, referrerEmail } = row.original;
				if (!referrerName) {
					return (
						<div className="flex flex-col items-center space-y-1">
							<span className="text-muted-foreground">—</span>
						</div>
					);
				}
				return (
					<div className="flex flex-col items-center space-y-1">
						<Truncated value={referrerName} className="text-sm" />
						{referrerEmail && (
							<Truncated
								value={referrerEmail}
								className="text-xs text-muted-foreground"
							/>
						)}
					</div>
				);
			},
		},
		{
			accessorKey: "lastLoginAt",
			header: () => <div className="text-center">Último Acesso</div>,
			cell: ({ row }) => (
				<div className="flex items-center justify-center">
					<span>
						{row.original.lastLoginAt
							? row.original.lastLoginAt.toLocaleDateString("pt-BR")
							: "—"}
					</span>
				</div>
			),
		},
		{
			accessorKey: "createdAt",
			header: () => <div className="text-center">Cadastro</div>,
			cell: ({ row }) => (
				<div className="flex items-center justify-center">
					<span>
						{row.original.createdAt
							? row.original.createdAt.toLocaleDateString("pt-BR")
							: "—"}
					</span>
				</div>
			),
		},
		{
			id: "actions",
			header: () => <div className="text-center">Ações</div>,
			cell: ({ row }) => (
				<div className="flex items-center justify-center">
					<MemberRowActions member={row.original} actions={actions} />
				</div>
			),
		},
	];
}
