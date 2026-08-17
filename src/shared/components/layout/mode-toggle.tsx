import { MoonIcon, SunIcon } from "lucide-react";
import * as React from "react";
import { Button } from "#/shared/components/ui/button";
import { Switch } from "#/shared/components/ui/switch";

type ThemeMode = "light" | "dark" | "auto";

function getStoredMode(): ThemeMode {
	if (typeof window === "undefined") return "auto";
	const stored = window.localStorage.getItem("theme");
	if (stored === "light" || stored === "dark" || stored === "auto")
		return stored;
	return "auto";
}

function applyThemeMode(mode: ThemeMode) {
	const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
	const resolved = mode === "auto" ? (prefersDark ? "dark" : "light") : mode;
	document.documentElement.classList.remove("light", "dark");
	document.documentElement.classList.add(resolved);
	if (mode === "auto") {
		document.documentElement.removeAttribute("data-theme");
	} else {
		document.documentElement.setAttribute("data-theme", mode);
	}
	document.documentElement.style.colorScheme = resolved;
}

// Switch binário (claro/escuro) — o modo "auto" (padrão do sistema) só existe
// como resolução inicial de quem nunca alternou manualmente; assim que o
// usuário mexe no switch, vira uma escolha explícita salva em localStorage.
export function ModeToggle() {
	const [isDark, setIsDark] = React.useState(false);

	React.useEffect(() => {
		const initial = getStoredMode();
		applyThemeMode(initial);
		const prefersDark = window.matchMedia(
			"(prefers-color-scheme: dark)",
		).matches;
		setIsDark(initial === "dark" || (initial === "auto" && prefersDark));
	}, []);

	function handleToggle(checked: boolean) {
		const next: ThemeMode = checked ? "dark" : "light";
		setIsDark(checked);
		applyThemeMode(next);
		window.localStorage.setItem("theme", next);
	}

	return (
		<>
			<Button
				type="button"
				variant="ghost"
				size="icon"
				onClick={() => handleToggle(!isDark)}
				aria-label={isDark ? "Mudar para tema claro" : "Mudar para tema escuro"}
				className="sm:hidden"
			>
				{isDark ? (
					<MoonIcon className="size-4" />
				) : (
					<SunIcon className="size-4" />
				)}
			</Button>

			<div className="hidden items-center gap-2 sm:flex">
				<SunIcon className="size-4 text-muted-foreground" />
				<Switch
					checked={isDark}
					onCheckedChange={handleToggle}
					aria-label={
						isDark ? "Mudar para tema claro" : "Mudar para tema escuro"
					}
				/>
				<MoonIcon className="size-4 text-muted-foreground" />
			</div>
		</>
	);
}
