import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { schema } from "#/core/db";
import { Button } from "#/shared/components/ui/button";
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
import {
	useCreateEstagio,
	useDeleteEstagio,
	useReorderEstagios,
	useUpdateEstagioFunil,
} from "../hooks/use-crm";
import {
	type CreateEstagioInput,
	createEstagioSchema,
} from "../schemas/estagio";

type Estagio = typeof schema.estagioFunil.$inferSelect;

function EstagioFormDialog({
	trigger,
	defaultValues,
	onSubmit,
}: {
	trigger: React.ReactNode;
	defaultValues: CreateEstagioInput;
	onSubmit: (values: CreateEstagioInput) => Promise<unknown>;
}) {
	const [open, setOpen] = useState(false);
	const form = useForm<CreateEstagioInput>({
		resolver: zodResolver(createEstagioSchema),
		defaultValues,
	});

	async function handleSubmit(values: CreateEstagioInput) {
		try {
			await onSubmit(values);
			toast.success("Estágio salvo.");
			setOpen(false);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Falha ao salvar.");
		}
	}

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>{trigger}</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Estágio do funil</DialogTitle>
				</DialogHeader>
				<Form {...form}>
					<form
						onSubmit={form.handleSubmit(handleSubmit)}
						className="space-y-4"
					>
						<FormField
							control={form.control}
							name="nome"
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
							name="cor"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Cor</FormLabel>
									<FormControl>
										<div className="flex items-center gap-2">
											<input
												type="color"
												value={field.value}
												onChange={(event) => field.onChange(event.target.value)}
												className="size-9 rounded-md border"
											/>
											<Input {...field} />
										</div>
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
			</DialogContent>
		</Dialog>
	);
}

export function EstagiosManager({ estagios }: { estagios: Estagio[] }) {
	const createEstagio = useCreateEstagio();
	const updateEstagioFunil = useUpdateEstagioFunil();
	const deleteEstagio = useDeleteEstagio();
	const reorderEstagios = useReorderEstagios();

	function move(index: number, direction: -1 | 1) {
		const target = index + direction;
		if (target < 0 || target >= estagios.length) return;
		const reordered = [...estagios];
		[reordered[index], reordered[target]] = [
			reordered[target],
			reordered[index],
		];
		reorderEstagios.mutate(
			reordered.map((estagio, i) => ({ id: estagio.id, ordem: i })),
		);
	}

	return (
		<div className="space-y-2">
			<div className="flex justify-end">
				<EstagioFormDialog
					trigger={
						<Button variant="outline" size="sm" className="gap-1">
							<Plus className="size-4" />
							Novo estágio
						</Button>
					}
					defaultValues={{ nome: "", cor: "#6b7280" }}
					onSubmit={(values) => createEstagio.mutateAsync(values)}
				/>
			</div>

			<div className="space-y-1">
				{estagios.map((estagio, index) => (
					<div
						key={estagio.id}
						className="flex items-center justify-between rounded-md border px-3 py-2"
					>
						<div className="flex items-center gap-2">
							<span
								className="size-3 rounded-full"
								style={{ backgroundColor: estagio.cor }}
							/>
							<span className="text-sm font-medium">{estagio.nome}</span>
						</div>
						<div className="flex items-center gap-1">
							<Button
								variant="ghost"
								size="icon-sm"
								disabled={index === 0}
								onClick={() => move(index, -1)}
							>
								<ArrowUp className="size-4" />
							</Button>
							<Button
								variant="ghost"
								size="icon-sm"
								disabled={index === estagios.length - 1}
								onClick={() => move(index, 1)}
							>
								<ArrowDown className="size-4" />
							</Button>
							<EstagioFormDialog
								trigger={
									<Button variant="ghost" size="icon-sm">
										<Pencil className="size-4 text-blue-600 dark:text-blue-400" />
									</Button>
								}
								defaultValues={{ nome: estagio.nome, cor: estagio.cor }}
								onSubmit={(values) =>
									updateEstagioFunil.mutateAsync({ ...values, id: estagio.id })
								}
							/>
							<Button
								variant="ghost"
								size="icon-sm"
								onClick={async () => {
									try {
										await deleteEstagio.mutateAsync(estagio.id);
										toast.success("Estágio excluído.");
									} catch (error) {
										toast.error(
											error instanceof Error
												? error.message
												: "Falha ao excluir.",
										);
									}
								}}
							>
								<Trash2 className="size-4 text-red-600 dark:text-red-400" />
							</Button>
						</div>
					</div>
				))}
			</div>
		</div>
	);
}
