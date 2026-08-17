import { createFileRoute, Link } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { ArrowLeft } from "lucide-react";
import { useMemberSubscriptionPayments } from "#/domain/assinaturas/hooks/use-assinaturas";
import { ProfileInfoRows } from "#/domain/dashboard/components/settings/profile-info-rows";
import { AdminActivateSubscriptionDialog } from "#/domain/members/components/admin-activate-subscription-dialog";
import { AdminRevokeSubscriptionDialog } from "#/domain/members/components/admin-revoke-subscription-dialog";
import { useMember } from "#/domain/members/hooks/use-members";
import { PageContainer } from "#/shared/components/layout/page-container";
import { Badge } from "#/shared/components/ui/badge";
import {
	Card,
	CardAction,
	CardContent,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import { Separator } from "#/shared/components/ui/separator";

export const Route = createFileRoute(
	"/(dashboard)/(admin)/gerenciar-usuarios/$userId/",
)({
	head: () => ({
		meta: [
			{ title: "Perfil do usuário — Abyo" },
			{
				name: "description",
				content: "Visão administrativa do perfil de um member.",
			},
		],
	}),
	component: MemberProfilePage,
});

const SUBSCRIPTION_STATUS_LABELS: Record<string, string> = {
	trial: "Teste",
	pending: "Aguardando pagamento",
	active: "Ativa",
	past_due: "Atrasada",
	canceled: "Cancelada",
	expired: "Expirada",
};

const PIX_CHARGE_STATUS_LABELS: Record<string, string> = {
	pending: "Pendente",
	confirmed: "Pago",
	expired: "Expirado",
};

function formatCentsToBRL(cents: number) {
	return (cents / 100).toLocaleString("pt-BR", {
		style: "currency",
		currency: "BRL",
	});
}

// Mesmo conteúdo da aba "Perfil" de /configuracoes, sem tabs — visão de um
// admin/seat sobre o perfil de um member, somente leitura (ProfileInfoRows
// sem `onSave`).
function MemberProfilePage() {
	const { userId } = Route.useParams();
	const memberQuery = useMember(userId);
	const paymentsQuery = useMemberSubscriptionPayments(userId);

	if (memberQuery.isPending) {
		return (
			<PageContainer>
				<p className="text-muted-foreground">Carregando…</p>
			</PageContainer>
		);
	}
	if (!memberQuery.data) {
		return (
			<PageContainer>
				<p className="text-muted-foreground">Usuário não encontrado.</p>
			</PageContainer>
		);
	}

	const member = memberQuery.data;
	const canRevoke =
		!member.planIsDefault &&
		["trial", "active", "past_due"].includes(member.subscriptionStatus ?? "");
	const subscriptionEndDate =
		member.subscriptionStatus === "trial"
			? member.subscriptionTrialExpiresAt
			: member.subscriptionEndDate;
	const initials = member.name
		.split(" ")
		.map((n) => n[0])
		.slice(0, 2)
		.join("")
		.toUpperCase();

	return (
		<PageContainer>
			<Link
				to="/gerenciar-usuarios"
				search={{
					search: "",
					status: "all",
					subscriptionStatus: "all",
					planId: "all",
					sort: "name_asc",
					page: 1,
					pageSize: 20,
				}}
				className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
			>
				<ArrowLeft className="size-4" />
				Voltar
			</Link>

			<div className="flex items-center gap-4">
				<div className="relative h-20 w-20 overflow-hidden rounded-full border bg-muted">
					{member.image ? (
						<Image
							src={member.image}
							alt={member.name}
							width={80}
							height={80}
							className="object-cover object-center"
						/>
					) : (
						<div className="flex h-full w-full items-center justify-center">
							<span className="text-lg font-bold text-muted-foreground">
								{initials}
							</span>
						</div>
					)}
				</div>
				<div>
					<div className="flex items-center gap-2">
						<h1 className="text-xl font-semibold">{member.name}</h1>
						{member.banned ? (
							<Badge variant="destructive">Banido</Badge>
						) : member.approved ? (
							<Badge variant="secondary">Aprovado</Badge>
						) : (
							<Badge variant="outline">Pendente</Badge>
						)}
					</div>
					<p className="text-sm text-muted-foreground">{member.email}</p>
				</div>
			</div>

			{member.banned && member.banReason && (
				<p className="text-sm text-destructive">
					Motivo do banimento: {member.banReason}
				</p>
			)}

			<Card>
				<CardHeader>
					<CardTitle className="text-lg">Sobre</CardTitle>
				</CardHeader>
				<CardContent className="flex flex-col gap-3 pt-0">
					<ProfileInfoRows
						values={{
							name: member.name,
							email: member.email,
							phone: member.phone ?? "",
							cpf: member.cpf ?? "",
							cnpj: member.cnpj ?? "",
							street: member.street ?? "",
							number: member.number ?? "",
							complement: member.complement ?? "",
							neighborhood: member.neighborhood ?? "",
							city: member.city ?? "",
							uf: member.uf ?? "",
							cep: member.cep ?? "",
						}}
					/>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle className="text-lg">Indicação e assinatura</CardTitle>
					<CardAction className="flex gap-2">
						{canRevoke && <AdminRevokeSubscriptionDialog userId={member.id} />}
						<AdminActivateSubscriptionDialog userId={member.id} />
					</CardAction>
				</CardHeader>
				<CardContent className="flex flex-col gap-3 pt-0">
					<div className="rounded-lg border p-4">
						<div className="flex items-center justify-between py-2">
							<span className="text-sm text-muted-foreground">
								Código de indicação
							</span>
							<span className="text-sm font-medium">{member.referralCode}</span>
						</div>
						<Separator className="opacity-20" />
						<div className="flex items-center justify-between py-2">
							<span className="text-sm text-muted-foreground">
								Indicado por
							</span>
							<span className="text-sm font-medium">
								{member.referrerName
									? `${member.referrerName} (${member.referrerEmail})`
									: "—"}
							</span>
						</div>
						<Separator className="opacity-20" />
						<div className="flex items-center justify-between py-2">
							<span className="text-sm text-muted-foreground">
								Plano / assinatura
							</span>
							<span className="text-sm font-medium">
								{member.planName
									? `${member.planName} — ${
											SUBSCRIPTION_STATUS_LABELS[
												member.subscriptionStatus ?? ""
											] ?? member.subscriptionStatus
										}`
									: "Sem assinatura"}
							</span>
						</div>
						{subscriptionEndDate && (
							<>
								<Separator className="opacity-20" />
								<div className="flex items-center justify-between py-2">
									<span className="text-sm text-muted-foreground">
										{member.subscriptionStatus === "trial"
											? "Teste expira em"
											: "Vencimento"}
									</span>
									<span className="text-sm font-medium">
										{subscriptionEndDate.toLocaleDateString("pt-BR")}
									</span>
								</div>
							</>
						)}
						<Separator className="opacity-20" />
						<div className="flex items-center justify-between py-2">
							<span className="text-sm text-muted-foreground">
								Último acesso
							</span>
							<span className="text-sm font-medium">
								{member.lastLoginAt
									? member.lastLoginAt.toLocaleDateString("pt-BR")
									: "—"}
							</span>
						</div>
						<Separator className="opacity-20" />
						<div className="flex items-center justify-between py-2">
							<span className="text-sm text-muted-foreground">Cadastro</span>
							<span className="text-sm font-medium">
								{member.createdAt.toLocaleDateString("pt-BR")}
							</span>
						</div>
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle className="text-lg">Histórico de pagamento</CardTitle>
				</CardHeader>
				<CardContent className="flex flex-col gap-3 pt-0">
					{paymentsQuery.isPending ? (
						<p className="text-sm text-muted-foreground">Carregando…</p>
					) : !paymentsQuery.data || paymentsQuery.data.length === 0 ? (
						<p className="text-sm text-muted-foreground">
							Nenhuma cobrança de mensalidade encontrada.
						</p>
					) : (
						<div className="rounded-lg border p-4">
							{paymentsQuery.data.map((payment, index) => (
								<div key={payment.id}>
									{index > 0 && <Separator className="opacity-20" />}
									<div className="flex items-center justify-between py-2">
										<div className="flex flex-col">
											<span className="text-sm font-medium">
												{formatCentsToBRL(payment.totalAmountInCents)}
											</span>
											<span className="text-xs text-muted-foreground">
												{payment.createdAt.toLocaleDateString("pt-BR")}
												{payment.confirmedAt
													? ` — pago em ${payment.confirmedAt.toLocaleDateString("pt-BR")}`
													: ""}
											</span>
										</div>
										<Badge
											variant={
												payment.status === "confirmed"
													? "secondary"
													: payment.status === "expired"
														? "destructive"
														: "outline"
											}
										>
											{PIX_CHARGE_STATUS_LABELS[payment.status] ??
												payment.status}
										</Badge>
									</div>
								</div>
							))}
						</div>
					)}
				</CardContent>
			</Card>
		</PageContainer>
	);
}
