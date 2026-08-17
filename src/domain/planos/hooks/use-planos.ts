import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createBenefit } from "../server/create-benefit";
import { createPlan } from "../server/create-plan";
import { deleteBenefit } from "../server/delete-benefit";
import { deletePlan } from "../server/delete-plan";
import { getBenefitsCatalog } from "../server/get-benefits-catalog";
import { listActivePlans } from "../server/list-active-plans";
import { listBenefits } from "../server/list-benefits";
import { listPlans } from "../server/list-plans";
import { reorderBenefits } from "../server/reorder-benefits";
import { updateBenefit } from "../server/update-benefit";
import { updatePlan } from "../server/update-plan";

export function usePlans() {
	return useQuery({
		queryKey: ["plans"],
		queryFn: () => listPlans(),
	});
}

export function useActivePlans() {
	return useQuery({
		queryKey: ["active-plans"],
		queryFn: () => listActivePlans(),
	});
}

export function useCreatePlan() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof createPlan>[0]["data"]) =>
			createPlan({ data }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["plans"] }),
	});
}

export function useUpdatePlan() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updatePlan>[0]["data"]) =>
			updatePlan({ data }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["plans"] }),
	});
}

export function useDeletePlan() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => deletePlan({ data: { id } }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["plans"] }),
	});
}

export function useBenefits() {
	return useQuery({
		queryKey: ["plan-benefits"],
		queryFn: () => listBenefits(),
	});
}

// Catálogo sem gate de permissão — pra telas de member (plans-list).
export function useBenefitsCatalog() {
	return useQuery({
		queryKey: ["benefits-catalog"],
		queryFn: () => getBenefitsCatalog(),
	});
}

export function useCreateBenefit() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof createBenefit>[0]["data"]) =>
			createBenefit({ data }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["plan-benefits"] });
			queryClient.invalidateQueries({ queryKey: ["benefits-catalog"] });
		},
	});
}

export function useUpdateBenefit() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updateBenefit>[0]["data"]) =>
			updateBenefit({ data }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["plan-benefits"] });
			queryClient.invalidateQueries({ queryKey: ["benefits-catalog"] });
		},
	});
}

export function useDeleteBenefit() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => deleteBenefit({ data: { id } }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["plan-benefits"] });
			queryClient.invalidateQueries({ queryKey: ["benefits-catalog"] });
			queryClient.invalidateQueries({ queryKey: ["plans"] });
			queryClient.invalidateQueries({ queryKey: ["active-plans"] });
		},
	});
}

export function useReorderBenefits() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (order: Array<{ id: string; displayOrder: number }>) =>
			reorderBenefits({ data: { order } }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["plan-benefits"] });
			queryClient.invalidateQueries({ queryKey: ["benefits-catalog"] });
		},
	});
}
