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
	type MetaCloudCredentials,
	metaCloudCredentialsSchema,
} from "../schemas/config";

export function MetaCloudConfigForm() {
	const saveConfig = useSaveWhatsAppConfig();

	const form = useForm<MetaCloudCredentials>({
		resolver: zodResolver(metaCloudCredentialsSchema),
		defaultValues: { phoneNumberId: "", accessToken: "" },
	});

	async function handleSubmit(values: MetaCloudCredentials) {
		try {
			await saveConfig.mutateAsync({
				provider: "meta_cloud",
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
					name="phoneNumberId"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Phone Number ID</FormLabel>
							<FormControl>
								<Input {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>
				<FormField
					control={form.control}
					name="accessToken"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Access Token</FormLabel>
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
