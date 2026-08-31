import { useState } from "react";
import { toast } from "sonner";
import type { z } from "zod";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import { Input } from "#/shared/components/ui/input";
import {
	useActivateWhatsAppConfig,
	useSendTestMessage,
	useTestWhatsAppConnection,
	useWhatsAppConfigStatus,
} from "../hooks/use-whatsapp";
import type { whatsappProviderSchema } from "../schemas/config";

type Provider = z.infer<typeof whatsappProviderSchema>;

export function ConfigStatusPanel({ provider }: { provider: Provider }) {
	const statusQuery = useWhatsAppConfigStatus();
	const testConnection = useTestWhatsAppConnection();
	const activateConfig = useActivateWhatsAppConfig();
	const sendTestMessage = useSendTestMessage();

	const [testNumber, setTestNumber] = useState("");
	const [testText, setTestText] = useState(
		"Teste de integração — Garagem SaaS.",
	);

	const status = statusQuery.data?.find((s) => s.provider === provider);

	async function handleTest() {
		try {
			const result = await testConnection.mutateAsync({ provider });
			if (result.ok) {
				toast.success(result.message);
			} else {
				toast.error(result.message);
			}
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao testar a conexão.",
			);
		}
	}

	async function handleActivate() {
		try {
			await activateConfig.mutateAsync({ provider });
			toast.success("Provider ativado.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Falha ao ativar.");
		}
	}

	async function handleSendTest() {
		try {
			const result = await sendTestMessage.mutateAsync({
				to: testNumber,
				text: testText,
			});
			if (result.success) {
				toast.success("Mensagem de teste enviada.");
			} else {
				toast.error(result.error ?? "Falha ao enviar.");
			}
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Falha ao enviar.");
		}
	}

	return (
		<div className="space-y-4 rounded-lg border p-4">
			<div className="flex items-center gap-2">
				<span className="text-sm font-medium">Status</span>
				{status?.active ? (
					<Badge>Ativo</Badge>
				) : (
					<Badge variant="secondary">Inativo</Badge>
				)}
				{status?.lastTestOk ? (
					<Badge variant="outline">Conexão testada com sucesso</Badge>
				) : (
					<Badge variant="outline">Não testado</Badge>
				)}
			</div>

			<div className="flex items-center gap-2">
				<Button
					type="button"
					variant="outline"
					disabled={testConnection.isPending}
					onClick={handleTest}
				>
					Testar conexão
				</Button>
				<Button
					type="button"
					disabled={
						!status?.lastTestOk || status?.active || activateConfig.isPending
					}
					onClick={handleActivate}
				>
					{status?.active ? "Já ativo" : "Ativar"}
				</Button>
			</div>

			{status?.active && (
				<div className="space-y-2 border-t pt-4">
					<span className="text-sm font-medium">Enviar mensagem de teste</span>
					<div className="flex gap-2">
						<Input
							placeholder="Número (com DDI/DDD)"
							value={testNumber}
							onChange={(event) => setTestNumber(event.target.value)}
						/>
						<Input
							placeholder="Mensagem"
							value={testText}
							onChange={(event) => setTestText(event.target.value)}
						/>
						<Button
							type="button"
							variant="outline"
							disabled={!testNumber || sendTestMessage.isPending}
							onClick={handleSendTest}
						>
							Enviar
						</Button>
					</div>
				</div>
			)}
		</div>
	);
}
