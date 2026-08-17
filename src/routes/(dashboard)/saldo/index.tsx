import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import {
	useMyBalance,
	useMyWithdrawals,
	useRequestWithdrawal,
} from "#/domain/saques/hooks/use-saques";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import {
	CurrencyInput,
	formatCentsToBRL,
} from "#/shared/components/ui/currency-input";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/shared/components/ui/table";

// Saldo/saque é coisa de member (seção 5.7) — quem tem rede/comissão.
export const Route = createFileRoute("/(dashboard)/saldo/")({
	beforeLoad: ({ context }) => {
		if (context.user.accountType !== "member") {
			throw redirect({ to: "/dashboard" });
		}
	},
	head: () => ({
		meta: [
			{ title: "Meu saldo — Abyo" },
			{
				name: "description",
				content: "Comissões liberam para saque 7 dias após serem geradas.",
			},
		],
	}),
	component: SaldoPage,
});

const STATUS_LABELS = {
	pending: "Aguardando aprovação",
	approved: "Aprovado",
	paid: "Pago",
	rejected: "Rejeitado",
} as const;

function SaldoPage() {
	const balanceQuery = useMyBalance();
	const withdrawalsQuery = useMyWithdrawals();
	const requestWithdrawal = useRequestWithdrawal();
	const [amountInCents, setAmountInCents] = useState(0);

	const balance = balanceQuery.data;

	async function handleRequest() {
		try {
			await requestWithdrawal.mutateAsync(amountInCents);
			toast.success("Saque solicitado.");
			setAmountInCents(0);
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao solicitar saque.",
			);
		}
	}

	return (
		<PageContainer>
			<PageHeader
				title="Meu saldo"
				description="Comissões liberam para saque 7 dias após serem geradas."
			/>

			<div className="grid grid-cols-3 gap-4">
				<Card>
					<CardContent>
						<p className="text-sm text-muted-foreground">Disponível</p>
						<p className="text-2xl font-semibold">
							{formatCentsToBRL(balance?.availableBalanceInCents ?? 0)}
						</p>
					</CardContent>
				</Card>
				<Card>
					<CardContent>
						<p className="text-sm text-muted-foreground">Em carência</p>
						<p className="text-2xl font-semibold">
							{formatCentsToBRL(balance?.pendingBalanceInCents ?? 0)}
						</p>
					</CardContent>
				</Card>
				<Card>
					<CardContent>
						<p className="text-sm text-muted-foreground">Total sacado</p>
						<p className="text-2xl font-semibold">
							{formatCentsToBRL(balance?.totalWithdrawnInCents ?? 0)}
						</p>
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardContent className="flex items-end gap-3">
					<div className="space-y-1">
						<label htmlFor="withdrawal-amount" className="text-sm font-medium">
							Valor do saque
						</label>
						<CurrencyInput
							id="withdrawal-amount"
							className="w-48"
							value={amountInCents}
							onChange={setAmountInCents}
						/>
					</div>
					<Button
						disabled={
							amountInCents <= 0 ||
							requestWithdrawal.isPending ||
							amountInCents > (balance?.availableBalanceInCents ?? 0)
						}
						onClick={handleRequest}
					>
						Solicitar saque
					</Button>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Histórico</CardTitle>
				</CardHeader>
				<CardContent>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Valor</TableHead>
								<TableHead>Status</TableHead>
								<TableHead>Solicitado em</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{withdrawalsQuery.data?.map((withdrawal) => (
								<TableRow key={withdrawal.id}>
									<TableCell>
										{formatCentsToBRL(withdrawal.amountInCents)}
									</TableCell>
									<TableCell>
										<Badge
											variant={
												withdrawal.status === "paid"
													? "secondary"
													: withdrawal.status === "rejected"
														? "destructive"
														: "outline"
											}
										>
											{STATUS_LABELS[withdrawal.status]}
										</Badge>
									</TableCell>
									<TableCell>
										{withdrawal.requestedAt.toLocaleDateString("pt-BR")}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</CardContent>
			</Card>
		</PageContainer>
	);
}
