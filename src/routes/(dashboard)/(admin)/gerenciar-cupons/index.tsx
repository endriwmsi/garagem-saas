import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { CouponForm } from "#/domain/cupons/components/coupon-form";
import { useCoupons, useDeleteCoupon } from "#/domain/cupons/hooks/use-coupons";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import { Card, CardContent } from "#/shared/components/ui/card";
import { formatCentsToBRL } from "#/shared/components/ui/currency-input";
import {
	Dialog,
	DialogContent,
	DialogTrigger,
} from "#/shared/components/ui/dialog";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/shared/components/ui/table";

export const Route = createFileRoute("/(dashboard)/(admin)/gerenciar-cupons/")({
	head: () => ({
		meta: [
			{ title: "Cupons — Abyo" },
			{
				name: "description",
				content: "Cupons de desconto aplicáveis na criação de envios.",
			},
		],
	}),
	component: CuponsPage,
});

function formatDiscount(
	discountType: "percentage" | "fixed",
	discountValue: number,
): string {
	return discountType === "percentage"
		? `${(discountValue / 100).toLocaleString("pt-BR")}%`
		: formatCentsToBRL(discountValue);
}

function CuponsPage() {
	const couponsQuery = useCoupons();
	const deleteCoupon = useDeleteCoupon();
	const [editingId, setEditingId] = useState<string | null>(null);
	const [dialogOpen, setDialogOpen] = useState(false);

	const editing = couponsQuery.data?.find((c) => c.id === editingId) ?? null;

	async function handleDelete(id: string) {
		try {
			await deleteCoupon.mutateAsync(id);
			toast.success("Cupom excluído.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao excluir o cupom.",
			);
		}
	}

	return (
		<PageContainer>
			<PageHeader
				title="Cupons"
				description="Cupons de desconto aplicáveis na criação de envios."
				actions={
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
								Novo cupom
							</Button>
						</DialogTrigger>
						<DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
							<CouponForm
								coupon={editing}
								onDone={() => setDialogOpen(false)}
							/>
						</DialogContent>
					</Dialog>
				}
			/>

			<Card>
				<CardContent>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Código</TableHead>
								<TableHead>Desconto</TableHead>
								<TableHead>Usos</TableHead>
								<TableHead>Status</TableHead>
								<TableHead />
							</TableRow>
						</TableHeader>
						<TableBody>
							{couponsQuery.data?.map((coupon) => (
								<TableRow key={coupon.id}>
									<TableCell className="font-medium">{coupon.code}</TableCell>
									<TableCell>
										{formatDiscount(coupon.discountType, coupon.discountValue)}
									</TableCell>
									<TableCell>
										{coupon.usageCount}
										{coupon.usageLimit ? ` / ${coupon.usageLimit}` : ""}
									</TableCell>
									<TableCell>
										<Badge variant={coupon.active ? "secondary" : "outline"}>
											{coupon.active ? "Ativo" : "Inativo"}
										</Badge>
									</TableCell>
									<TableCell className="space-x-2 text-right">
										<Button
											variant="ghost"
											size="sm"
											onClick={() => {
												setEditingId(coupon.id);
												setDialogOpen(true);
											}}
										>
											Editar
										</Button>
										<Button
											variant="ghost"
											size="sm"
											onClick={() => handleDelete(coupon.id)}
										>
											Excluir
										</Button>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>

					{couponsQuery.data?.length === 0 && (
						<p className="py-6 text-center text-sm text-muted-foreground">
							Nenhum cupom cadastrado.
						</p>
					)}
				</CardContent>
			</Card>
		</PageContainer>
	);
}
