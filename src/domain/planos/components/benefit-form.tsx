import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "#/shared/components/ui/button";
import {
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "#/shared/components/ui/dialog";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "#/shared/components/ui/form";
import { Input } from "#/shared/components/ui/input";
import { useCreateBenefit, useUpdateBenefit } from "../hooks/use-planos";
import { type BenefitInput, benefitSchema } from "../schemas/benefit";

export interface BenefitRow extends BenefitInput {
	id: string;
}

export function BenefitForm({
	benefit,
	nextDisplayOrder,
	onDone,
}: {
	benefit: BenefitRow | null;
	nextDisplayOrder: number;
	onDone: () => void;
}) {
	const createBenefit = useCreateBenefit();
	const updateBenefit = useUpdateBenefit();

	const form = useForm<BenefitInput>({
		resolver: zodResolver(benefitSchema),
		defaultValues: {
			label: benefit?.label ?? "",
			displayOrder: benefit?.displayOrder ?? nextDisplayOrder,
		},
	});

	async function onSubmit(values: BenefitInput) {
		try {
			if (benefit) {
				await updateBenefit.mutateAsync({ ...values, id: benefit.id });
			} else {
				await createBenefit.mutateAsync(values);
			}
			toast.success("Benefício salvo.");
			onDone();
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao salvar o benefício.",
			);
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
				<DialogHeader>
					<DialogTitle>
						{benefit ? "Editar benefício" : "Novo benefício"}
					</DialogTitle>
				</DialogHeader>

				<FormField
					control={form.control}
					name="label"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Nome</FormLabel>
							<FormControl>
								<Input {...field} placeholder="Ex.: Suporte prioritário" />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<DialogFooter>
					<Button type="submit" disabled={form.formState.isSubmitting}>
						Salvar
					</Button>
				</DialogFooter>
			</form>
		</Form>
	);
}
