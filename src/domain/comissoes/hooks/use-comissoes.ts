import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
	commissionStatusValues,
	ListCommissionsSearch,
} from "../schemas/commission";
import { getCommissionSummary } from "../server/get-commission-summary";
import { listCommissions } from "../server/list-commissions";
import { setCommissionStatus } from "../server/set-commission-status";

export function useCommissions(search: ListCommissionsSearch) {
	return useQuery({
		queryKey: ["commissions", search],
		queryFn: () => listCommissions({ data: search }),
	});
}

export function useCommissionSummary() {
	return useQuery({
		queryKey: ["commission-summary"],
		queryFn: () => getCommissionSummary(),
	});
}

export function useSetCommissionStatus() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: {
			id: string;
			status: (typeof commissionStatusValues)[number];
		}) => setCommissionStatus({ data }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["commissions"] });
			queryClient.invalidateQueries({ queryKey: ["commission-summary"] });
		},
	});
}
