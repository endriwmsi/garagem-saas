import { useMutation } from "@tanstack/react-query";
import { consultaPublica } from "../server/consulta-publica";

export function useConsultaPublica() {
	return useMutation({
		mutationFn: (documento: string) => consultaPublica({ data: { documento } }),
	});
}
