import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { acceptInvitation } from "../server/accept-invitation";
import { banSeat } from "../server/ban-seat";
import { inviteSeat } from "../server/invite-seat";
import { listSeats } from "../server/list-seats";
import { revokeInvitation } from "../server/revoke-invitation";

export function useSeats() {
	return useQuery({
		queryKey: ["seats"],
		queryFn: () => listSeats(),
	});
}

export function useInviteSeat() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof inviteSeat>[0]["data"]) =>
			inviteSeat({ data }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["seats"] });
		},
	});
}

export function useRevokeInvitation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (invitationId: string) =>
			revokeInvitation({ data: { invitationId } }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["seats"] });
		},
	});
}

export function useBanSeat() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (userId: string) => banSeat({ data: { userId } }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["seats"] });
		},
	});
}

export function useAcceptInvitation() {
	return useMutation({
		mutationFn: (data: Parameters<typeof acceptInvitation>[0]["data"]) =>
			acceptInvitation({ data }),
	});
}
