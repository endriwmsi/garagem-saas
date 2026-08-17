import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
	useCreateAnnouncement,
	useUpdateAnnouncement,
} from "#/domain/dashboard/hooks/use-dashboard";
import { announcementTypeConfig } from "#/domain/dashboard/lib/announcement-types";
import {
	type CreateAnnouncementInput,
	createAnnouncementSchema,
} from "#/domain/dashboard/schemas/announcement";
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
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/shared/components/ui/select";
import { Textarea } from "#/shared/components/ui/textarea";
import { cn } from "#/shared/lib/utils";
import type { AnnouncementRow } from "./announcement-item";

const announcementTypeEntries = Object.entries(announcementTypeConfig) as [
	keyof typeof announcementTypeConfig,
	(typeof announcementTypeConfig)[keyof typeof announcementTypeConfig],
][];

export function AnnouncementForm({
	announcement,
	onDone,
}: {
	announcement?: AnnouncementRow;
	onDone: () => void;
}) {
	const createAnnouncement = useCreateAnnouncement();
	const updateAnnouncement = useUpdateAnnouncement();
	const isEditing = !!announcement;

	const form = useForm<CreateAnnouncementInput>({
		resolver: zodResolver(createAnnouncementSchema),
		defaultValues: {
			title: announcement?.title ?? "",
			description: announcement?.description ?? "",
			type: announcement?.type ?? "info",
			active: announcement?.active ?? true,
			premiumOnly: announcement?.premiumOnly ?? false,
		},
	});

	async function onSubmit(values: CreateAnnouncementInput) {
		try {
			if (announcement) {
				await updateAnnouncement.mutateAsync({
					...values,
					id: announcement.id,
				});
				toast.success("Aviso atualizado.");
			} else {
				await createAnnouncement.mutateAsync(values);
				toast.success("Aviso publicado.");
			}
			form.reset();
			onDone();
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao salvar o aviso.",
			);
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
				<DialogHeader>
					<DialogTitle>{isEditing ? "Editar aviso" : "Novo aviso"}</DialogTitle>
				</DialogHeader>

				<FormField
					control={form.control}
					name="title"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Título</FormLabel>
							<FormControl>
								<Input placeholder="Ex.: Manutenção programada" {...field} />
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
								<Textarea rows={3} {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={form.control}
					name="type"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Prioridade</FormLabel>
							<Select value={field.value} onValueChange={field.onChange}>
								<FormControl>
									<SelectTrigger className="w-full">
										<SelectValue />
									</SelectTrigger>
								</FormControl>
								<SelectContent>
									{announcementTypeEntries.map(([value, config]) => (
										<SelectItem key={value} value={value}>
											<config.icon
												className={cn("h-4 w-4", config.iconClassName)}
											/>
											{config.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
							<FormMessage />
						</FormItem>
					)}
				/>

				<div className="flex items-center gap-6">
					<FormField
						control={form.control}
						name="active"
						render={({ field }) => (
							<div className="flex items-center gap-2 text-sm">
								<Checkbox
									id="announcement-active"
									checked={field.value}
									onCheckedChange={field.onChange}
								/>
								<label htmlFor="announcement-active">Ativo</label>
							</div>
						)}
					/>
					<FormField
						control={form.control}
						name="premiumOnly"
						render={({ field }) => (
							<div className="flex items-center gap-2 text-sm">
								<Checkbox
									id="announcement-premium"
									checked={field.value}
									onCheckedChange={field.onChange}
								/>
								<label htmlFor="announcement-premium">Só assinantes</label>
							</div>
						)}
					/>
				</div>

				<DialogFooter>
					<Button type="submit" disabled={form.formState.isSubmitting}>
						{isEditing ? "Salvar" : "Publicar"}
					</Button>
				</DialogFooter>
			</form>
		</Form>
	);
}
