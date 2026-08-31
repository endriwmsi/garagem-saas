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
import { Input } from "#/shared/components/ui/input";
import { useSaveWhatsAppConfig } from "../hooks/use-whatsapp";
import {
	type EvolutionCredentials,
	evolutionCredentialsSchema,
} from "../schemas/config";

export function EvolutionConfigForm() {
	const saveConfig = useSaveWhatsAppConfig();

	const form = useForm<EvolutionCredentials>({
		resolver: zodResolver(evolutionCredentialsSchema),
		defaultValues: { baseUrl: "", apiKey: "", instanceName: "" },
	});

	async function handleSubmit(values: EvolutionCredentials) {
		try {
			await saveConfig.mutateAsync({
				provider: "evolution",
				credentials: values,
			});
			toast.success("Credenciais salvas. Teste a conexão antes de ativar.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Falha ao salvar.");
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
				<FormField
					control={form.control}
					name="baseUrl"
					render={({ field }) => (
						<FormItem>
							<FormLabel>URL base</FormLabel>
							<FormControl>
								<Input placeholder="https://evolution.exemplo.com" {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>
				<FormField
					control={form.control}
					name="instanceName"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Nome da instância</FormLabel>
							<FormControl>
								<Input {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>
				<FormField
					control={form.control}
					name="apiKey"
					render={({ field }) => (
						<FormItem>
							<FormLabel>API Key</FormLabel>
							<FormControl>
								<Input type="password" {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>
				<Button type="submit" disabled={form.formState.isSubmitting}>
					Salvar credenciais
				</Button>
			</form>
		</Form>
	);
}
