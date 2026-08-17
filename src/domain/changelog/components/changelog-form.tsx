import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "#/shared/components/ui/button";
import { Checkbox } from "#/shared/components/ui/checkbox";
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
import { Textarea } from "#/shared/components/ui/textarea";
import { sanitizeSlugInput } from "#/shared/lib/slug";
import { useCreateChangelog, useUpdateChangelog } from "../hooks/use-changelog";
import { type ChangelogInput, changelogSchema } from "../schemas/changelog";

export type ChangelogRow = Omit<ChangelogInput, "slug" | "summary"> & {
	id: string;
	slug: string;
	summary: string | null;
};

export function ChangelogForm({
	changelog,
	onDone,
}: {
	changelog: ChangelogRow | null;
	onDone: () => void;
}) {
	const createChangelog = useCreateChangelog();
	const updateChangelog = useUpdateChangelog();

	const form = useForm<ChangelogInput>({
		resolver: zodResolver(changelogSchema),
		defaultValues: {
			title: changelog?.title ?? "",
			slug: changelog?.slug ?? "",
			summary: changelog?.summary ?? "",
			content: changelog?.content ?? "",
			published: changelog?.published ?? false,
		},
	});

	async function onSubmit(values: ChangelogInput) {
		try {
			if (changelog) {
				await updateChangelog.mutateAsync({ ...values, id: changelog.id });
			} else {
				await createChangelog.mutateAsync(values);
			}
			toast.success("Changelog salvo.");
			onDone();
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao salvar o changelog.",
			);
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
				<DialogHeader>
					<DialogTitle>
						{changelog ? "Editar changelog" : "Novo changelog"}
					</DialogTitle>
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
					name="slug"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Slug (opcional — gerado do título se vazio)</FormLabel>
							<FormControl>
								<Input
									placeholder="gerado-automaticamente"
									{...field}
									onChange={(event) =>
										field.onChange(sanitizeSlugInput(event.target.value))
									}
								/>
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={form.control}
					name="summary"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Resumo (opcional)</FormLabel>
							<FormControl>
								<Input {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={form.control}
					name="content"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Conteúdo</FormLabel>
							<FormControl>
								<Textarea rows={8} {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={form.control}
					name="published"
					render={({ field }) => (
						<div className="flex items-center gap-2 text-sm">
							<Checkbox
								id="changelog-published"
								checked={field.value}
								onCheckedChange={field.onChange}
							/>
							<label htmlFor="changelog-published">Publicado</label>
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
