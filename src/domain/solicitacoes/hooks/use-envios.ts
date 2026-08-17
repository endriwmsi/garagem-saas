import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ListEnviosSearch } from "../schemas/envio";
import { createEnvio } from "../server/create-envio";
import { createEnvioPixCharge } from "../server/create-pix-charge";
import { deleteEnvio } from "../server/delete-envio";
import { getEnvio } from "../server/get-envio";
import { getLatestEnvios } from "../server/get-latest-envios";
import { getPixChargeStatus } from "../server/get-pix-charge-status";
import { listEnvios } from "../server/list-envios";
import { notifyEnvioUser } from "../server/notify-envio-user";
import { processCustomer } from "../server/process-customer";
import {
	confirmCustomerDocumentUpload,
	getCustomerDocumentUploadUrl,
} from "../server/upload-customer-document";

export function useEnvios(search: ListEnviosSearch) {
	return useQuery({
		queryKey: ["envios", search],
		queryFn: () => listEnvios({ data: search }),
	});
}

export function useLatestEnvios() {
	return useQuery({
		queryKey: ["envios", "latest"],
		queryFn: () => getLatestEnvios(),
	});
}

export function useEnvio(id: string | undefined) {
	return useQuery({
		queryKey: ["envios", id],
		queryFn: () => getEnvio({ data: id as string }),
		enabled: Boolean(id),
	});
}

export function useCreateEnvio() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof createEnvio>[0]["data"]) =>
			createEnvio({ data }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["envios"] }),
	});
}

export function useCreatePixCharge() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (serviceRequestIds: string[]) =>
			createEnvioPixCharge({ data: { serviceRequestIds } }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["envios"] });
		},
	});
}

// Polling enquanto o modal de pagamento está aberto (seção 7) — o webhook da
// Woovi é quem confirma de verdade, isto só reflete o que já foi gravado.
// `refetchInterval` só roda com `enabled`, então some assim que o modal
// fecha ou o pagamento já foi confirmado.
export function usePixChargeStatus(
	pixChargeId: string | undefined,
	options?: { enabled?: boolean },
) {
	return useQuery({
		queryKey: ["pix-charge-status", pixChargeId],
		queryFn: () => getPixChargeStatus({ data: pixChargeId as string }),
		enabled: Boolean(pixChargeId) && (options?.enabled ?? true),
		refetchInterval: 3000,
	});
}

export function useProcessCustomer() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof processCustomer>[0]["data"]) =>
			processCustomer({ data }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["envios"] });
			// Mesma coluna (service_request_customer.status) exibida em
			// gerenciar-clientes — sem isso a tabela de fichas fica com o status
			// antigo em cache depois de editar por aqui.
			queryClient.invalidateQueries({ queryKey: ["fichas"] });
		},
	});
}

export function useDeleteEnvio() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (serviceRequestId: string) =>
			deleteEnvio({ data: serviceRequestId }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["envios"] }),
	});
}

export function useNotifyEnvioUser() {
	return useMutation({
		mutationFn: (data: Parameters<typeof notifyEnvioUser>[0]["data"]) =>
			notifyEnvioUser({ data }),
	});
}

export function useUploadCustomerDocument() {
	return useMutation({
		mutationFn: async ({
			serviceRequestId,
			customerId,
			file,
		}: {
			serviceRequestId: string;
			customerId: string;
			file: File;
		}) => {
			const { uploadUrl, publicUrl } = await getCustomerDocumentUploadUrl({
				data: {
					serviceRequestId,
					customerId,
					contentType: file.type,
					fileName: file.name,
				},
			});

			const uploadResponse = await fetch(uploadUrl, {
				method: "PUT",
				headers: { "content-type": file.type },
				body: file,
			});
			if (!uploadResponse.ok) {
				throw new Error("Falha ao enviar o documento.");
			}

			return confirmCustomerDocumentUpload({
				data: {
					serviceRequestId,
					customerId,
					url: publicUrl,
					name: file.name,
					mimeType: file.type,
					size: file.size,
				},
			});
		},
	});
}
