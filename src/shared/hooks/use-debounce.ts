import { useEffect, useState } from "react";

/** Devolve `value` só depois de `delayMs` sem mudar — para disparar busca ao
 * parar de digitar, não a cada tecla e não só no "Enter"/submit. */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
	const [debounced, setDebounced] = useState(value);

	useEffect(() => {
		const timeout = setTimeout(() => setDebounced(value), delayMs);
		return () => clearTimeout(timeout);
	}, [value, delayMs]);

	return debounced;
}
