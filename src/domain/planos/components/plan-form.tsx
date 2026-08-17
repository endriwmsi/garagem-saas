import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "#/shared/components/ui/button";
import { Checkbox } from "#/shared/components/ui/checkbox";
import { CurrencyInput } from "#/shared/components/ui/currency-input";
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
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/shared/components/ui/select";
import { Textarea } from "#/shared/components/ui/textarea";
import { useBenefits, useCreatePlan, useUpdatePlan } from "../hooks/use-planos";
import { type PlanInput, planSchema } from "../schemas/plan";

export type PlanRow = Omit<PlanInput, "description" | "benefitIds"> & {
	id: string;
	description: string | null;
	benefitIds: string[];
};

const CYCLE_LABELS = {
	MONTHLY: "Mensal",
	QUARTERLY: "Trimestral",
	SEMIANNUALLY: "Semestral",
	ANNUALLY: "Anual",
} as const;

export function PlanForm({
	plan,
	onDone,
}: {
	plan: PlanRow | null;
	onDone: () => void;
}) {
	const createPlan = useCreatePlan();
	const updatePlan = useUpdatePlan();

	const benefitsQuery = useBenefits();

	const form = useForm<PlanInput>({
		resolver: zodResolver(planSchema),
		defaultValues: {
			name: plan?.name ?? "",
			description: plan?.description ?? "",
			cycle: plan?.cycle ?? "MONTHLY",
			priceInCents: plan?.priceInCents ?? 0,
			warningDays: plan?.warningDays ?? [5, 3, 1],
			isActive: plan?.isActive ?? true,
			displayOrder: plan?.displayOrder ?? 0,
			benefitIds: plan?.benefitIds ?? [],
			allowsReferralPricing: plan?.allowsReferralPricing ?? false,
		},
	});

	async function onSubmit(values: PlanInput) {
		try {
			if (plan) {
				await updatePlan.mutateAsync({ ...values, id: plan.id });
			} else {
				await createPlan.mutateAsync(values);
			}
			toast.success("Plano salvo.");
			onDone();
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao salvar o plano.",
			);
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
				<DialogHeader>
					<DialogTitle>{plan ? "Editar plano" : "Novo plano"}</DialogTitle>
				</DialogHeader>

				<FormField
					control={form.control}
					name="name"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Nome</FormLabel>
							<FormControl>
								<Input {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={form.control}
					name="description"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Descrição (opcional)</FormLabel>
							<FormControl>
								<Textarea {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<div className="grid grid-cols-2 gap-4">
					<FormField
						control={form.control}
						name="cycle"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Ciclo</FormLabel>
								<Select onValueChange={field.onChange} value={field.value}>
									<FormControl>
										<SelectTrigger className="w-full">
											<SelectValue />
										</SelectTrigger>
									</FormControl>
									<SelectContent>
										{Object.entries(CYCLE_LABELS).map(([value, label]) => (
											<SelectItem key={value} value={value}>
												{label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
								<FormMessage />
							</FormItem>
						)}
					/>
					<FormField
						control={form.control}
						name="priceInCents"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Preço</FormLabel>
								<FormControl>
									<CurrencyInput
										value={field.value}
										onChange={field.onChange}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
				</div>

				<FormField
					control={form.control}
					name="warningDays"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Avisar N dias antes do vencimento</FormLabel>
							<FormControl>
								<Input
									placeholder="Ex.: 5, 3, 1"
									value={field.value.join(", ")}
									onChange={(event) =>
										field.onChange(
											event.target.value
												.split(",")
												.map((v) => Number.parseInt(v.trim(), 10))
												.filter((n) => Number.isFinite(n) && n > 0),
										)
									}
								/>
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<div className="grid grid-cols-2 gap-4">
					<FormField
						control={form.control}
						name="displayOrder"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Ordem de exibição</FormLabel>
								<FormControl>
									<Input
										type="number"
										min="0"
										value={field.value}
										onChange={(event) =>
											field.onChange(Number(event.target.value))
										}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
					<FormField
						control={form.control}
						name="isActive"
						render={({ field }) => (
							<div className="flex items-center gap-2 self-end pb-2 text-sm">
								<Checkbox
									id="plan-active"
									checked={field.value}
									onCheckedChange={field.onChange}
								/>
								<label htmlFor="plan-active">Ativo</label>
							</div>
						)}
					/>
				</div>

				<FormField
					control={form.control}
					name="allowsReferralPricing"
					render={({ field }) => (
						<div className="flex items-center gap-2 text-sm">
							<Checkbox
								id="plan-allows-referral-pricing"
								checked={field.value}
								onCheckedChange={field.onChange}
							/>
							<label htmlFor="plan-allows-referral-pricing">
								Permite gerenciar preço de custo dos indicados (rede)
							</label>
						</div>
					)}
				/>

				<FormField
					control={form.control}
					name="benefitIds"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Benefícios</FormLabel>
							{benefitsQuery.data?.length === 0 ? (
								<p className="text-xs text-muted-foreground">
									Nenhum benefício cadastrado ainda — cadastre em "Gerenciar
									benefícios".
								</p>
							) : (
								<div className="space-y-2 rounded-md border p-3">
									{benefitsQuery.data?.map((benefit) => {
										const checked = field.value.includes(benefit.id);
										return (
											<div
												key={benefit.id}
												className="flex items-center gap-2 text-sm"
											>
												<Checkbox
													id={`benefit-${benefit.id}`}
													checked={checked}
													onCheckedChange={(next) =>
														field.onChange(
															next
																? [...field.value, benefit.id]
																: field.value.filter((id) => id !== benefit.id),
														)
													}
												/>
												<label htmlFor={`benefit-${benefit.id}`}>
													{benefit.label}
												</label>
											</div>
										);
									})}
								</div>
							)}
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
