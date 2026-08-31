import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "#/shared/components/ui/button";
import { CurrencyInput } from "#/shared/components/ui/currency-input";
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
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
import { Separator } from "#/shared/components/ui/separator";
import { useUpdatePin, useUpdateRemuneracao } from "../hooks/use-equipe";
import {
	type UpdatePinInput,
	type UpdateRemuneracaoInput,
	updatePinSchema,
	updateRemuneracaoSchema,
} from "../schemas/funcionario";

function PinForm({ userId }: { userId: string }) {
	const updatePin = useUpdatePin();

	const form = useForm<UpdatePinInput>({
		resolver: zodResolver(updatePinSchema),
		defaultValues: { userId, pin: "" },
	});

	async function onSubmit(values: UpdatePinInput) {
		try {
			await updatePin.mutateAsync(values);
			toast.success("PIN do painel de mecânicos atualizado.");
			form.reset({ userId, pin: "" });
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao atualizar o PIN.",
			);
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
				<FormField
					control={form.control}
					name="pin"
					render={({ field }) => (
						<FormItem>
							<FormLabel>PIN do painel de mecânicos (4 a 6 dígitos)</FormLabel>
							<FormControl>
								<Input
									{...field}
									inputMode="numeric"
									maxLength={6}
									placeholder="••••"
								/>
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>
				<Button
					type="submit"
					variant="outline"
					size="sm"
					disabled={form.formState.isSubmitting}
				>
					Redefinir PIN
				</Button>
			</form>
		</Form>
	);
}

export function RemuneracaoDialog({
	userId,
	userName,
	salarioFixoCentavos,
	valorHoraCentavos,
}: {
	userId: string;
	userName: string;
	salarioFixoCentavos: number | null;
	valorHoraCentavos: number | null;
}) {
	const [open, setOpen] = useState(false);
	const updateRemuneracao = useUpdateRemuneracao();

	const form = useForm<UpdateRemuneracaoInput>({
		resolver: zodResolver(updateRemuneracaoSchema),
		defaultValues: { userId, salarioFixoCentavos, valorHoraCentavos },
	});

	async function onSubmit(values: UpdateRemuneracaoInput) {
		try {
			await updateRemuneracao.mutateAsync(values);
			toast.success("Remuneração atualizada.");
			setOpen(false);
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao atualizar.",
			);
		}
	}

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button variant="ghost" size="sm">
					Remuneração
				</Button>
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Remuneração de {userName}</DialogTitle>
				</DialogHeader>
				<Form {...form}>
					<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
						<FormField
							control={form.control}
							name="salarioFixoCentavos"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Salário fixo (opcional)</FormLabel>
									<FormControl>
										<CurrencyInput
											value={field.value}
											onChange={(cents) => field.onChange(cents || null)}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
						<FormField
							control={form.control}
							name="valorHoraCentavos"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Valor por hora (opcional)</FormLabel>
									<FormControl>
										<CurrencyInput
											value={field.value}
											onChange={(cents) => field.onChange(cents || null)}
										/>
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
				<Separator />
				<PinForm userId={userId} />
			</DialogContent>
		</Dialog>
	);
}
