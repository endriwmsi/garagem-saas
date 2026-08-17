import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getPixChargeStatus } from "#/domain/solicitacoes/server/get-pix-charge-status";
import { activateSubscription } from "../server/activate-subscription";
import { adminActivateSubscription } from "../server/admin-activate-subscription";
import { adminRevokeSubscription } from "../server/admin-revoke-subscription";
import { cancelSubscription } from "../server/cancel-subscription";
import { getMemberSubscriptionPayments } from "../server/get-member-subscription-payments";
import { getMySubscription } from "../server/get-my-subscription";
import { startTrialSubscription } from "../server/start-trial-subscription";

export function useMySubscription() {
	return useQuery({
		queryKey: ["my-subscription"],
		queryFn: () => getMySubscription(),
	});
}

export function useActivateSubscription() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (planId: string) => activateSubscription({ data: { planId } }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["my-subscription"] });
		},
	});
}

export function useStartTrialSubscription() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (planId: string) =>
			startTrialSubscription({ data: { planId } }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["my-subscription"] });
		},
	});
}

export function useAdminActivateSubscription() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (
			data: Parameters<typeof adminActivateSubscription>[0]["data"],
		) => adminActivateSubscription({ data }),
		onSuccess: (_result, variables) => {
			queryClient.invalidateQueries({
				queryKey: ["members", "detail", variables.userId],
			});
			queryClient.invalidateQueries({ queryKey: ["members"] });
		},
	});
}

export function useAdminRevokeSubscription() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (userId: string) =>
			adminRevokeSubscription({ data: { userId } }),
		onSuccess: (_result, userId) => {
			queryClient.invalidateQueries({
				queryKey: ["members", "detail", userId],
			});
			queryClient.invalidateQueries({ queryKey: ["members"] });
		},
	});
}

export function useCancelSubscription() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: () => cancelSubscription(),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["my-subscription"] });
		},
	});
}

export function useMemberSubscriptionPayments(userId: string) {
	return useQuery({
		queryKey: ["member-subscription-payments", userId],
		queryFn: () => getMemberSubscriptionPayments({ data: { userId } }),
	});
}

// Polling da cobrança da assinatura enquanto o modal está aberto —
// reaproveita a mesma server function de `solicitacoes`, genérica o
// bastante (só valida `userId`, não depende de service_request).
export function useSubscriptionPixChargeStatus(
	pixChargeId: string | undefined,
	options?: { enabled?: boolean },
) {
	return useQuery({
		queryKey: ["subscription-pix-charge-status", pixChargeId],
		queryFn: () => getPixChargeStatus({ data: pixChargeId as string }),
		enabled: Boolean(pixChargeId) && (options?.enabled ?? true),
		refetchInterval: 3000,
	});
}
