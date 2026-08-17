import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { approveWithdrawal } from "../server/approve-withdrawal";
import { getMyBalance } from "../server/get-my-balance";
import { listMyWithdrawals } from "../server/list-my-withdrawals";
import { listWithdrawals } from "../server/list-withdrawals";
import { markWithdrawalPaid } from "../server/mark-withdrawal-paid";
import { rejectWithdrawal } from "../server/reject-withdrawal";
import { requestWithdrawal } from "../server/request-withdrawal";

export function useMyBalance() {
	return useQuery({
		queryKey: ["my-balance"],
		queryFn: () => getMyBalance(),
	});
}

export function useMyWithdrawals() {
	return useQuery({
		queryKey: ["my-withdrawals"],
		queryFn: () => listMyWithdrawals(),
	});
}

export function useRequestWithdrawal() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (amountInCents: number) =>
			requestWithdrawal({ data: { amountInCents } }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["my-balance"] });
			queryClient.invalidateQueries({ queryKey: ["my-withdrawals"] });
		},
	});
}

export function useWithdrawals() {
	return useQuery({
		queryKey: ["withdrawals"],
		queryFn: () => listWithdrawals(),
	});
}

export function useApproveWithdrawal() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => approveWithdrawal({ data: { id } }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["withdrawals"] });
		},
	});
}

export function useMarkWithdrawalPaid() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => markWithdrawalPaid({ data: { id } }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["withdrawals"] });
		},
	});
}

export function useRejectWithdrawal() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: { id: string; notes?: string }) =>
			rejectWithdrawal({ data }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["withdrawals"] });
		},
	});
}
