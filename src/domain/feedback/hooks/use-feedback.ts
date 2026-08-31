import { useQuery } from "@tanstack/react-query";
import { listFeedback } from "../server/list-feedback";

export function useFeedbackList() {
	return useQuery({
		queryKey: ["feedback"],
		queryFn: () => listFeedback(),
	});
}
