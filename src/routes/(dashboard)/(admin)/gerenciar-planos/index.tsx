import { createFileRoute } from "@tanstack/react-router";
import { Check, ListChecks, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BenefitsManager } from "#/domain/planos/components/benefits-manager";
import { PlanForm } from "#/domain/planos/components/plan-form";
import {
	useBenefits,
	useDeletePlan,
	usePlans,
} from "#/domain/planos/hooks/use-planos";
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
import { formatCentsToBRL } from "#/shared/components/ui/currency-input";
import {
	Dialog,
	DialogContent,
	DialogTrigger,
} from "#/shared/components/ui/dialog";
import { cn } from "#/shared/lib/utils";

export const Route = createFileRoute("/(dashboard)/(admin)/gerenciar-planos/")({
	head: () => ({
		meta: [
			{ title: "Planos — Abyo" },
			{
				name: "description",
				content: "Planos de assinatura oferecidos aos members.",
			},
		],
	}),
	component: PlanosPage,
});

const CYCLE_LABELS: Record<string, string> = {
	MONTHLY: "Mensal",
	QUARTERLY: "Trimestral",
	SEMIANNUALLY: "Semestral",
	ANNUALLY: "Anual",
};

function PlanosPage() {
	const plansQuery = usePlans();
	const benefitsQuery = useBenefits();
	const deletePlan = useDeletePlan();
	const [editingId, setEditingId] = useState<string | null>(null);
	const [dialogOpen, setDialogOpen] = useState(false);
	const [benefitsDialogOpen, setBenefitsDialogOpen] = useState(false);

	const editing = plansQuery.data?.find((p) => p.id === editingId) ?? null;

	async function handleDelete(id: string) {
		try {
			await deletePlan.mutateAsync(id);
			toast.success("Plano excluído.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao excluir o plano.",
			);
		}
	}

	return (
		<PageContainer>
			<PageHeader
				title="Planos"
				description="Planos de assinatura oferecidos aos members."
				actions={
					<div className="flex gap-2">
						<Dialog
							open={benefitsDialogOpen}
							onOpenChange={setBenefitsDialogOpen}
						>
							<DialogTrigger asChild>
								<Button variant="outline">
									<ListChecks className="mr-2 h-4 w-4" />
									Gerenciar benefícios
								</Button>
							</DialogTrigger>
							<DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
								<BenefitsManager benefits={benefitsQuery?.data ?? []} />
							</DialogContent>
						</Dialog>

						<Dialog
							open={dialogOpen}
							onOpenChange={(open) => {
								setDialogOpen(open);
								if (!open) setEditingId(null);
							}}
						>
							<DialogTrigger asChild>
								<Button
									onClick={() => {
										setEditingId(null);
										setDialogOpen(true);
									}}
								>
									Novo plano
								</Button>
							</DialogTrigger>
							<DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
								<PlanForm plan={editing} onDone={() => setDialogOpen(false)} />
							</DialogContent>
						</Dialog>
					</div>
				}
			/>

			{plansQuery.data?.length === 0 ? (
				<Card>
					<CardContent>
						<p className="py-6 text-center text-sm text-muted-foreground">
							Nenhum plano cadastrado.
						</p>
					</CardContent>
				</Card>
			) : (
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{plansQuery.data?.map((plan) => (
						<Card key={plan.id} className="flex flex-col">
							<CardHeader>
								<div className="flex items-start justify-between gap-2">
									<div>
										<CardTitle className="text-base">{plan.name}</CardTitle>
										{plan.description && (
											<p className="text-xs text-muted-foreground">
												{plan.description}
											</p>
										)}
									</div>
									<Badge variant={plan.isActive ? "secondary" : "outline"}>
										{plan.isActive ? "Ativo" : "Inativo"}
									</Badge>
								</div>
							</CardHeader>
							<CardContent className="flex flex-1 flex-col gap-4">
								<p className="text-2xl font-semibold">
									{formatCentsToBRL(plan.priceInCents)}
									<span className="text-sm font-normal text-muted-foreground">
										/{CYCLE_LABELS[plan.cycle] ?? plan.cycle}
									</span>
								</p>

								<ul className="flex-1 space-y-1.5 text-sm">
									{benefitsQuery?.data?.map((benefit) => {
										const has = plan.benefitIds.includes(benefit.id);
										return (
											<li
												key={benefit.id}
												className={cn(
													"flex items-center gap-2",
													!has && "text-muted-foreground",
												)}
											>
												{has ? (
													<Check className="h-4 w-4 shrink-0 text-primary" />
												) : (
													<X className="h-4 w-4 shrink-0" />
												)}
												{benefit.label}
											</li>
										);
									})}
									{benefitsQuery?.data?.length === 0 && (
										<li className="text-muted-foreground">
											Nenhum benefício cadastrado.
										</li>
									)}
								</ul>

								<div className="flex justify-end gap-2">
									<Button
										variant="ghost"
										size="sm"
										onClick={() => {
											setEditingId(plan.id);
											setDialogOpen(true);
										}}
									>
										Editar
									</Button>
									<Button
										variant="ghost"
										size="sm"
										onClick={() => handleDelete(plan.id)}
									>
										Excluir
									</Button>
								</div>
							</CardContent>
						</Card>
					))}
				</div>
			)}
		</PageContainer>
	);
}
