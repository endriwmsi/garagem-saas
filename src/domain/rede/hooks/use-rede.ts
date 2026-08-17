import { useQuery } from "@tanstack/react-query";
import { getFullNetwork } from "../server/get-full-network";
import { getMyNetwork } from "../server/get-my-network";

export function useFullNetwork() {
	return useQuery({
		queryKey: ["rede", "full"],
		queryFn: () => getFullNetwork(),
	});
}

export function useMyNetwork(options?: { enabled?: boolean }) {
	return useQuery({
		queryKey: ["rede", "my"],
		queryFn: () => getMyNetwork(),
		enabled: options?.enabled ?? true,
	});
}
