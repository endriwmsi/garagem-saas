import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
	useActivateGatewayConfig,
	useGatewayConfigs,
	useSaveGatewayConfig,
	useTestGatewayConnection,
} from "#/domain/gateways/hooks/use-gateways";
import {
	type GatewayConfigInput,
	gatewayConfigInputSchema,
} from "#/domain/gateways/schemas/gateway-config";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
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
import { Separator } from "#/shared/components/ui/separator";

const PROVIDER_HELP: Record<
	"woovi" | "asaas",
	{
		name: string;
		keyLabel: string;
		helpText: string;
		// Eventos que o client (`woovi-client.ts`/`asaas-client.ts`) realmente
		// trata — sem marcar esses ao criar o webhook no painel do provider, a
		// confirmação de pagamento e/ou o estorno não chegam pra plataforma.
		webhookEvents: string[];
	}
> = {
	woovi: {
		name: "Woovi",
		keyLabel: "App ID",
		helpText:
			"No painel da Woovi: Configurações → Aplicações → copie o App ID (Client_Id/Client_Secret combinados).",
		webhookEvents: [
			"OPENPIX:CHARGE_COMPLETED",
			"OPENPIX:CHARGE_CONFIRMED",
			"OPENPIX:TRANSACTION_REFUND_RECEIVED",
		],
	},
	asaas: {
		name: "Asaas",
		keyLabel: "Chave de API",
		helpText:
			"No painel do Asaas: Integrações → Chave de API → gere e copie a chave.",
		webhookEvents: [
			"PAYMENT_CONFIRMED",
			"PAYMENT_RECEIVED",
			"PAYMENT_REFUNDED",
			"PAYMENT_PARTIALLY_REFUNDED",
		],
	},
};

export function GatewayConfigForm({
	provider,
}: {
	provider: "woovi" | "asaas";
}) {
	const configsQuery = useGatewayConfigs();
	const saveConfig = useSaveGatewayConfig();
	const testConnection = useTestGatewayConnection();
	const activateConfig = useActivateGatewayConfig();

	const config = configsQuery.data?.find((c) => c.provider === provider);
	const otherActive = configsQuery.data?.find(
		(c) => c.provider !== provider && c.active,
	);
	const help = PROVIDER_HELP[provider];

	const form = useForm<GatewayConfigInput>({
		resolver: zodResolver(gatewayConfigInputSchema),
		defaultValues:
			provider === "woovi"
				? { provider: "woovi", appId: "", env: "sandbox" }
				: { provider: "asaas", apiKey: "", env: "sandbox" },
	});

	async function onSubmit(values: GatewayConfigInput) {
		try {
			await saveConfig.mutateAsync(values);
			toast.success(
				"Credenciais salvas. Teste a conexão antes de ativar este gateway.",
			);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Falha ao salvar.");
		}
	}

	async function handleTest() {
		try {
			await testConnection.mutateAsync(provider);
			toast.success("Conexão validada com sucesso.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao testar conexão.",
			);
		}
	}

	async function handleActivate() {
		try {
			await activateConfig.mutateAsync(provider);
			toast.success("Gateway ativado.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Falha ao ativar.");
		}
	}

	// Só o path é determinístico entre servidor e cliente — a origem
	// completa (pro contratante colar no painel do gateway) só é conhecida
	// no browser; setar em useEffect evita hydration mismatch (SSR sempre
	// renderiza o path relativo primeiro, cliente atualiza depois do mount).
	const [webhookUrl, setWebhookUrl] = useState("/api/webhooks/payments");
	useEffect(() => {
		setWebhookUrl(`${window.location.origin}/api/webhooks/payments`);
	}, []);

	return (
		<div className="space-y-6">
			<Card className="rounded-sm">
				<CardHeader className="flex-row items-center justify-between pb-2">
					<CardTitle className="text-base">Status</CardTitle>
					{config?.active ? (
						<Badge className="bg-emerald-600 text-white">Ativo</Badge>
					) : config?.lastTestOk ? (
						<Badge variant="secondary">Configurado, inativo</Badge>
					) : (
						<Badge variant="outline">Não configurado</Badge>
					)}
				</CardHeader>
				<CardContent className="space-y-1 text-sm text-muted-foreground">
					{config?.lastTestedAt ? (
						<p>
							Último teste em{" "}
							{new Date(config.lastTestedAt).toLocaleString("pt-BR")} —{" "}
							{config.lastTestOk ? "sucesso" : "falhou"}
						</p>
					) : (
						<p>Nenhum teste de conexão realizado ainda.</p>
					)}
				</CardContent>
			</Card>

			<Form {...form}>
				<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
					<FormField
						control={form.control}
						name="env"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Ambiente</FormLabel>
								<Select onValueChange={field.onChange} value={field.value}>
									<FormControl>
										<SelectTrigger className="w-full">
											<SelectValue />
										</SelectTrigger>
									</FormControl>
									<SelectContent>
										<SelectItem value="sandbox">Sandbox (testes)</SelectItem>
										<SelectItem value="production">Produção</SelectItem>
									</SelectContent>
								</Select>
								<FormMessage />
							</FormItem>
						)}
					/>

					{provider === "woovi" ? (
						<FormField
							control={form.control}
							name="appId"
							render={({ field }) => (
								<FormItem>
									<FormLabel>{help.keyLabel}</FormLabel>
									<FormControl>
										<Input
											{...field}
											type="text"
											autoComplete="off"
											placeholder={help.keyLabel}
										/>
									</FormControl>
									<p className="text-xs text-muted-foreground">
										{help.helpText}
									</p>
									<FormMessage />
								</FormItem>
							)}
						/>
					) : (
						<FormField
							control={form.control}
							name="apiKey"
							render={({ field }) => (
								<FormItem>
									<FormLabel>{help.keyLabel}</FormLabel>
									<FormControl>
										<Input
											{...field}
											type="text"
											autoComplete="off"
											placeholder={help.keyLabel}
										/>
									</FormControl>
									<p className="text-xs text-muted-foreground">
										{help.helpText}
									</p>
									<FormMessage />
								</FormItem>
							)}
						/>
					)}

					<Button type="submit" disabled={saveConfig.isPending}>
						{saveConfig.isPending ? "Salvando..." : "Salvar credenciais"}
					</Button>
				</form>
			</Form>

			<Separator />

			<div className="space-y-3">
				<h3 className="text-sm font-medium">Webhook</h3>
				<p className="text-sm text-muted-foreground">
					Cadastre esta URL no painel do {help.name}, com o token abaixo no
					header de autenticação do webhook.
				</p>
				<CopyRow label="URL" value={webhookUrl} />
				{config?.webhookSecret && (
					<CopyRow label="Token" value={config.webhookSecret} />
				)}
				<div className="space-y-1.5 pt-1">
					<p className="text-xs font-medium text-muted-foreground">
						Marque estes eventos ao criar o webhook — sem eles a plataforma não
						recebe a confirmação de pagamento nem o estorno:
					</p>
					<div className="flex flex-wrap gap-1.5">
						{help.webhookEvents.map((event) => (
							<code
								key={event}
								className="rounded-md border bg-muted px-1.5 py-0.5 font-mono text-xs"
							>
								{event}
							</code>
						))}
					</div>
				</div>
			</div>

			<Separator />

			<div className="flex flex-wrap gap-2">
				<Button
					type="button"
					variant="outline"
					onClick={handleTest}
					disabled={!config || testConnection.isPending}
				>
					{testConnection.isPending ? "Testando..." : "Testar conexão"}
				</Button>
				<Button
					type="button"
					onClick={handleActivate}
					disabled={
						!config?.lastTestOk || config.active || activateConfig.isPending
					}
				>
					{activateConfig.isPending ? "Ativando..." : "Ativar este gateway"}
				</Button>
			</div>
			{otherActive && !config?.active && (
				<p className="text-xs text-muted-foreground">
					Ativar este gateway desativa automaticamente o {otherActive.provider}.
				</p>
			)}
		</div>
	);
}

function CopyRow({ label, value }: { label: string; value: string }) {
	return (
		<div className="flex items-center gap-2">
			<span className="w-14 shrink-0 text-xs text-muted-foreground">
				{label}
			</span>
			<p className="flex-1 break-all rounded-md bg-muted p-2 text-xs">
				{value}
			</p>
			<Button
				type="button"
				variant="outline"
				size="sm"
				onClick={() => {
					navigator.clipboard.writeText(value);
					toast.success("Copiado.");
				}}
			>
				Copiar
			</Button>
		</div>
	);
}
