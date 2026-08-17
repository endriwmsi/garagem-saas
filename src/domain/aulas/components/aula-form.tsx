import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useCreateAula, useUpdateAula } from "#/domain/aulas/hooks/use-aulas";
import {
	type CreateAulaInput,
	createAulaSchema,
} from "#/domain/aulas/schemas/aula";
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
import { Switch } from "#/shared/components/ui/switch";
import { Textarea } from "#/shared/components/ui/textarea";
import type { AulaRow } from "../types/aula";

type AulaFormProps = {
	aula: AulaRow | null;
	onDone: () => void;
};

export const AulaForm = ({ aula, onDone }: AulaFormProps) => {
	const createAula = useCreateAula();
	const updateAula = useUpdateAula();

	const form = useForm<CreateAulaInput>({
		resolver: zodResolver(createAulaSchema),
		defaultValues: {
			title: aula?.title ?? "",
			youtubeUrl: aula?.youtubeUrl ?? "",
			description: aula?.description ?? "",
			order: aula?.order ?? 0,
			active: aula?.active ?? true,
			seatOnly: aula?.seatOnly ?? false,
		},
	});

	async function onSubmit(values: CreateAulaInput) {
		try {
			if (aula) {
				await updateAula.mutateAsync({ ...values, id: aula.id });
			} else {
				await createAula.mutateAsync(values);
			}
			toast.success("Vídeo salvo.");
			onDone();
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao salvar o vídeo.",
			);
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
				<DialogHeader>
					<DialogTitle>{aula ? "Editar vídeo" : "Novo vídeo"}</DialogTitle>
				</DialogHeader>

				<FormField
					control={form.control}
					name="title"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Título</FormLabel>
							<FormControl>
								<Input {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={form.control}
					name="youtubeUrl"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Link do YouTube</FormLabel>
							<FormControl>
								<Input placeholder="https://youtu.be/..." {...field} />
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
							<FormLabel>Descrição</FormLabel>
							<FormControl>
								<Textarea rows={3} {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<div className="grid grid-cols-2 gap-4">
					<FormField
						control={form.control}
						name="order"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Ordem</FormLabel>
								<FormControl>
									<Input
										type="number"
										{...field}
										onChange={(e) => field.onChange(Number(e.target.value))}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
					<FormField
						control={form.control}
						name="active"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Ativo</FormLabel>
								<FormControl>
									<div>
										<Switch
											checked={field.value}
											onCheckedChange={field.onChange}
										/>
									</div>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
				</div>

				<FormField
					control={form.control}
					name="seatOnly"
					render={({ field }) => (
						<FormItem>
							<div className="flex items-center gap-2">
								<FormControl>
									<Switch
										checked={field.value}
										onCheckedChange={field.onChange}
									/>
								</FormControl>
								<FormLabel className="mt-0">
									Somente para administradores
								</FormLabel>
							</div>
							<p className="text-xs text-muted-foreground">
								Se ativado, este vídeo fica visível só para seats — members não
								verão em "Aulas".
							</p>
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
};
