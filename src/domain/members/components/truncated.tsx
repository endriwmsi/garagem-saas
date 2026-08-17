export function Truncated({
	value,
	className,
}: {
	value: string;
	className?: string;
}) {
	return (
		<span className={`block truncate ${className ?? ""}`} title={value}>
			{value}
		</span>
	);
}
