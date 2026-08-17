import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ListMembersSearch } from "../schemas/member";
import { approveMember } from "../server/approve-member";
import { banMember } from "../server/ban-member";
import { deleteMember } from "../server/delete-member";
import { getMember } from "../server/get-member";
import { getMembersForExport } from "../server/get-members-for-export";
import { listMembers } from "../server/list-members";
import { registerMember } from "../server/register-member";
import { rejectMember } from "../server/reject-member";
import { unbanMember } from "../server/unban-member";

export function useMembers(search: ListMembersSearch) {
	return useQuery({
		queryKey: ["members", search],
		queryFn: () => listMembers({ data: search }),
	});
}

export function useMember(userId: string) {
	return useQuery({
		queryKey: ["members", "detail", userId],
		queryFn: () => getMember({ data: { userId } }),
	});
}

export function useApproveMember() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (userId: string) => approveMember({ data: { userId } }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["members"] });
		},
	});
}

export function useRejectMember() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: { userId: string; reason?: string }) =>
			rejectMember({ data }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["members"] });
		},
	});
}

export function useBanMember() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: { userId: string; reason?: string }) =>
			banMember({ data }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["members"] });
		},
	});
}

export function useUnbanMember() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (userId: string) => unbanMember({ data: { userId } }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["members"] });
		},
	});
}

export function useDeleteMember() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (userId: string) => deleteMember({ data: { userId } }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["members"] });
		},
	});
}

export function useRegisterMember() {
	return useMutation({
		mutationFn: (data: Parameters<typeof registerMember>[0]["data"]) =>
			registerMember({ data }),
	});
}

export function useExportMembers() {
	return useMutation({
		mutationFn: (userIds: string[]) =>
			getMembersForExport({ data: { userIds } }),
	});
}
