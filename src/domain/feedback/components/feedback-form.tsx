import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "#/shared/components/ui/button";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "#/shared/components/ui/form";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/shared/components/ui/select";
import { Textarea } from "#/shared/components/ui/textarea";
import { useCreateFeedback } from "../hooks/use-feedback";
import {
	type CreateFeedbackInput,
	createFeedbackSchema,
} from "../schemas/feedback";

const TYPE_LABELS = {
	SUGGESTION: "Sugestão",
	BUG: "Problema/bug",
	PRAISE: "Elogio",
	OTHER: "Outro",
} as const;

// Único componente usado tanto na rota pública quanto dentro do dashboard
// (seção 5.11: "formulário público + autenticado") — funciona com ou sem
// sessão porque `createFeedback` no servidor decide sozinho, olhando o
// cookie de sessão, se anexa `userId` ou grava anônimo.
export function FeedbackForm() {
	const createFeedback = useCreateFeedback();

	const form = useForm<CreateFeedbackInput>({
		resolver: zodResolver(createFeedbackSchema),
		defaultValues: { type: "SUGGESTION", content: "" },
	});

	async function onSubmit(values: CreateFeedbackInput) {
		try {
			await createFeedback.mutateAsync(values);
			toast.success("Obrigado pelo seu feedback!");
			form.reset();
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao enviar feedback.",
			);
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
				<FormField
					control={form.control}
					name="type"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Tipo</FormLabel>
							<Select onValueChange={field.onChange} value={field.value}>
								<FormControl>
									<SelectTrigger className="w-full">
										<SelectValue />
									</SelectTrigger>
								</FormControl>
								<SelectContent>
									{Object.entries(TYPE_LABELS).map(([value, label]) => (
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
					name="content"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Mensagem</FormLabel>
							<FormControl>
								<Textarea rows={5} {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>
				<Button
					type="submit"
					className="w-full"
					disabled={form.formState.isSubmitting}
				>
					Enviar feedback
				</Button>
			</form>
		</Form>
	);
}
