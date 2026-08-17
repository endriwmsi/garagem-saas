import { useMutation, useQuery } from "@tanstack/react-query";
import { createFeedback } from "../server/create-feedback";
import { listFeedback } from "../server/list-feedback";

export function useCreateFeedback() {
	return useMutation({
		mutationFn: (data: Parameters<typeof createFeedback>[0]["data"]) =>
			createFeedback({ data }),
	});
}

export function useFeedbackList() {
	return useQuery({
		queryKey: ["feedback"],
		queryFn: () => listFeedback(),
	});
}
