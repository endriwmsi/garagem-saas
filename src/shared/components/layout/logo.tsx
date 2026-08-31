import type { HTMLAttributes } from "react";
import { cn } from "#/shared/lib/utils";

interface LogoProps extends HTMLAttributes<HTMLSpanElement> {
	className?: string;
	variant?: "full" | "compact";
}

export const Logo = ({ className, variant = "full", ...props }: LogoProps) => {
	return (
		<span
			data-logo="logo"
			className={cn(
				"font-bold tracking-tight text-lg leading-none whitespace-nowrap",
				className,
			)}
			{...props}
		>
			{variant === "compact" ? (
				<span className="text-primary">GSR</span>
			) : (
				<>
					<span className="text-primary">GSR</span>
					<span className="text-secondary-foreground"> Auto</span>
				</>
			)}
		</span>
	);
};

export default Logo;
