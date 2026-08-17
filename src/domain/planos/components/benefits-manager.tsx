import { useState } from "react";
import { toast } from "sonner";
import {
	BenefitForm,
	type BenefitRow,
} from "#/domain/planos/components/benefit-form";
import {
	useDeleteBenefit,
	useReorderBenefits,
} from "#/domain/planos/hooks/use-planos";
import { SortableList } from "#/shared/components/sortable-list";
import { Button } from "#/shared/components/ui/button";

export function BenefitsManager({ benefits }: { benefits: BenefitRow[] }) {
	const deleteBenefit = useDeleteBenefit();
	const reorderBenefits = useReorderBenefits();
	const [editingId, setEditingId] = useState<string | null>(null);
	const [formOpen, setFormOpen] = useState(false);

	const editing = benefits.find((b) => b.id === editingId) ?? null;
	const nextDisplayOrder = benefits.length;

	async function handleDelete(id: string) {
		try {
			await deleteBenefit.mutateAsync(id);
			toast.success("Benefício excluído.");
		} catch (error) {
			toast.error(
				error instanceof Error
					? error.message
					: "Falha ao excluir o benefício.",
			);
		}
	}

	if (formOpen) {
		return (
			<BenefitForm
				benefit={editing}
				nextDisplayOrder={nextDisplayOrder}
				onDone={() => {
					setFormOpen(false);
					setEditingId(null);
				}}
			/>
		);
	}

	return (
		<div className="space-y-4">
			<div className="flex items-center justify-between">
				<h2 className="text-lg font-semibold">Benefícios</h2>
				<Button
					size="sm"
					onClick={() => {
						setEditingId(null);
						setFormOpen(true);
					}}
				>
					Novo benefício
				</Button>
			</div>

			{benefits.length === 0 ? (
				<p className="text-sm text-muted-foreground">
					Nenhum benefício cadastrado.
				</p>
			) : (
				<SortableList
					items={benefits}
					onReorder={(items) => {
						reorderBenefits.mutate(
							items.map((item, index) => ({
								id: item.id,
								displayOrder: index,
							})),
						);
					}}
					renderItem={(benefit) => (
						<div className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
							<span>{benefit.label}</span>
							<div className="flex gap-1">
								<Button
									variant="ghost"
									size="sm"
									onClick={() => {
										setEditingId(benefit.id);
										setFormOpen(true);
									}}
								>
									Editar
								</Button>
								<Button
									variant="ghost"
									size="sm"
									onClick={() => handleDelete(benefit.id)}
								>
									Excluir
								</Button>
							</div>
						</div>
					)}
				/>
			)}
		</div>
	);
}
