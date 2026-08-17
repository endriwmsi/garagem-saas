import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "#/shared/components/ui/button";
import { Checkbox } from "#/shared/components/ui/checkbox";
import { CurrencyInput } from "#/shared/components/ui/currency-input";
import { DateTimePicker } from "#/shared/components/ui/date-time-picker";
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
import { useCreateCoupon, useUpdateCoupon } from "../hooks/use-coupons";
import type { CouponInput } from "../schemas/coupon";

export type CouponRow = Omit<CouponInput, "validFrom" | "validUntil"> & {
	id: string;
	validFrom: Date | null;
	validUntil: Date | null;
};

// `discountValue` do form é sempre em "unidade de exibição": percentual
// (ex.: 15 = 15%) ou centavos, conforme `discountType`. A conversão para
// pontos-base (seção 5.10: 1500 = 15,00%) só acontece no submit — o schema
// de persistência (`couponSchema`) já espera o valor final em pontos-base.
const couponFormSchema = z.object({
	code: z
		.string()
		.min(3, "Informe um código com pelo menos 3 caracteres.")
		.regex(/^[A-Z0-9-]+$/i, "Use apenas letras, números e hífen."),
	discountType: z.enum(["percentage", "fixed"]),
	discountValue: z.number().positive("Informe um valor de desconto."),
	usageLimit: z.number().int().min(1).nullable(),
	maxUsesPerUser: z.number().int().min(1).nullable(),
	active: z.boolean(),
	validFrom: z.string().nullable(),
	validUntil: z.string().nullable(),
});
type CouponFormInput = z.infer<typeof couponFormSchema>;

export function CouponForm({
	coupon,
	onDone,
}: {
	coupon: CouponRow | null;
	onDone: () => void;
}) {
	const createCoupon = useCreateCoupon();
	const updateCoupon = useUpdateCoupon();

	const form = useForm<CouponFormInput>({
		resolver: zodResolver(couponFormSchema),
		defaultValues: {
			code: coupon?.code ?? "",
			discountType: coupon?.discountType ?? "percentage",
			discountValue: coupon
				? coupon.discountType === "percentage"
					? coupon.discountValue / 100
					: coupon.discountValue
				: 0,
			usageLimit: coupon?.usageLimit ?? null,
			maxUsesPerUser: coupon?.maxUsesPerUser ?? null,
			active: coupon?.active ?? true,
			validFrom: coupon?.validFrom ? coupon.validFrom.toISOString() : null,
			validUntil: coupon?.validUntil ? coupon.validUntil.toISOString() : null,
		},
	});

	const discountType = form.watch("discountType");

	async function onSubmit(values: CouponFormInput) {
		const discountValue =
			values.discountType === "percentage"
				? Math.round(values.discountValue * 100)
				: values.discountValue;

		const payload = {
			code: values.code.toUpperCase(),
			discountType: values.discountType,
			discountValue,
			usageLimit: values.usageLimit,
			maxUsesPerUser: values.maxUsesPerUser,
			active: values.active,
			validFrom: values.validFrom,
			validUntil: values.validUntil,
		};

		try {
			if (coupon) {
				await updateCoupon.mutateAsync({ ...payload, id: coupon.id });
			} else {
				await createCoupon.mutateAsync(payload);
			}
			toast.success("Cupom salvo.");
			onDone();
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao salvar o cupom.",
			);
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
				<DialogHeader>
					<DialogTitle>{coupon ? "Editar cupom" : "Novo cupom"}</DialogTitle>
				</DialogHeader>

				<FormField
					control={form.control}
					name="code"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Código</FormLabel>
							<FormControl>
								<Input
									placeholder="Ex.: BEMVINDO10"
									{...field}
									onChange={(event) =>
										field.onChange(event.target.value.toUpperCase())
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
						name="discountType"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Tipo de desconto</FormLabel>
								<Select onValueChange={field.onChange} value={field.value}>
									<FormControl>
										<SelectTrigger className="w-full">
											<SelectValue />
										</SelectTrigger>
									</FormControl>
									<SelectContent>
										<SelectItem value="percentage">Percentual</SelectItem>
										<SelectItem value="fixed">Valor fixo</SelectItem>
									</SelectContent>
								</Select>
								<FormMessage />
							</FormItem>
						)}
					/>
					<FormField
						control={form.control}
						name="discountValue"
						render={({ field }) =>
							discountType === "fixed" ? (
								<FormItem>
									<FormLabel>Valor do desconto</FormLabel>
									<FormControl>
										<CurrencyInput
											value={field.value}
											onChange={field.onChange}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							) : (
								<FormItem>
									<FormLabel>Desconto (%)</FormLabel>
									<FormControl>
										<Input
											type="number"
											step="0.01"
											min="0"
											placeholder="Ex.: 15"
											value={field.value || ""}
											onChange={(event) =>
												field.onChange(Number(event.target.value))
											}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)
						}
					/>
				</div>

				<div className="grid grid-cols-2 gap-4">
					<FormField
						control={form.control}
						name="usageLimit"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Limite de usos (opcional)</FormLabel>
								<FormControl>
									<Input
										type="number"
										min="1"
										value={field.value ?? ""}
										onChange={(event) =>
											field.onChange(
												event.target.value ? Number(event.target.value) : null,
											)
										}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
					<FormField
						control={form.control}
						name="maxUsesPerUser"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Máx. por usuário (opcional)</FormLabel>
								<FormControl>
									<Input
										type="number"
										min="1"
										value={field.value ?? ""}
										onChange={(event) =>
											field.onChange(
												event.target.value ? Number(event.target.value) : null,
											)
										}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
				</div>

				<div className="grid grid-cols-1 gap-4">
					<FormField
						control={form.control}
						name="validFrom"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Válido a partir de (opcional)</FormLabel>
								<FormControl>
									<DateTimePicker
										value={field.value ? new Date(field.value) : undefined}
										onChange={(date) =>
											field.onChange(date ? date.toISOString() : null)
										}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
					<FormField
						control={form.control}
						name="validUntil"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Válido até (opcional)</FormLabel>
								<FormControl>
									<DateTimePicker
										value={field.value ? new Date(field.value) : undefined}
										onChange={(date) =>
											field.onChange(date ? date.toISOString() : null)
										}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
				</div>

				<FormField
					control={form.control}
					name="active"
					render={({ field }) => (
						<div className="flex items-center gap-2 text-sm">
							<Checkbox
								id="coupon-active"
								checked={field.value}
								onCheckedChange={field.onChange}
							/>
							<label htmlFor="coupon-active">Ativo</label>
						</div>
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
