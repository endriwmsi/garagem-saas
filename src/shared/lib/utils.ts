import type { ClassValue } from "clsx";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

export const getUserInitials = (name: string) => {
	const nameParts = name.trim().split(/\s+/);
	const firstInitial = nameParts[0] ? nameParts[0][0].toUpperCase() : "";
	const lastInitial = nameParts[nameParts.length - 1]
		? nameParts[nameParts.length - 1][0].toUpperCase()
		: "";
	return nameParts.length > 1 ? `${firstInitial}${lastInitial}` : firstInitial;
};

export const formatShortName = (name: string) => {
	const nameParts = name.trim().split(/\s+/);
	if (nameParts.length < 2) return nameParts[0] ?? "";
	const lastInitial = nameParts[nameParts.length - 1][0]?.toUpperCase() ?? "";
	return `${nameParts[0]} ${lastInitial}.`;
};

export const formatCurrency = (cents: number) => {
	return (cents / 100).toLocaleString("pt-BR", {
		style: "currency",
		currency: "BRL",
	});
};

export const formatCentsToBRL = (cents: number): string => {
	return (cents / 100).toLocaleString("pt-BR", {
		style: "currency",
		currency: "BRL",
	});
};

export const formatDocumento = (documento: string) => {
	const digits = documento.replace(/\D/g, "");
	if (digits.length === 11) {
		return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
	}
	if (digits.length === 14) {
		return digits.replace(
			/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/,
			"$1.$2.$3/$4-$5",
		);
	}
	return documento;
};
