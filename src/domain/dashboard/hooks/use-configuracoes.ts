import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getInstanceSettings } from "../server/get-instance-settings";
import { updateTrialDuration } from "../server/update-trial-duration";

export function useInstanceSettings(enabled = true) {
	return useQuery({
		queryKey: ["instance-settings"],
		queryFn: () => getInstanceSettings(),
		enabled,
	});
}

export function useUpdateTrialDuration() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (trialDurationDays: number) =>
			updateTrialDuration({ data: { trialDurationDays } }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["instance-settings"] });
		},
	});
}
