import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createCoupon } from "../server/create-coupon";
import { deleteCoupon } from "../server/delete-coupon";
import { listCoupons } from "../server/list-coupons";
import { updateCoupon } from "../server/update-coupon";

export function useCoupons() {
	return useQuery({
		queryKey: ["coupons"],
		queryFn: () => listCoupons(),
	});
}

export function useCreateCoupon() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof createCoupon>[0]["data"]) =>
			createCoupon({ data }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["coupons"] }),
	});
}

export function useUpdateCoupon() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updateCoupon>[0]["data"]) =>
			updateCoupon({ data }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["coupons"] }),
	});
}

export function useDeleteCoupon() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => deleteCoupon({ data: { id } }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["coupons"] }),
	});
}
