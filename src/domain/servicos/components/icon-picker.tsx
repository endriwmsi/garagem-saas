import { IconChevronDown } from "@tabler/icons-react";
import { Button } from "#/shared/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "#/shared/components/ui/popover";
import { cn } from "#/shared/lib/utils";
import {
	getServiceIcon,
	SERVICE_ICON_NAMES,
	SERVICE_ICONS,
} from "../lib/service-icons";

export function IconPicker({
	value,
	onChange,
}: {
	value: string | null | undefined;
	onChange: (value: string) => void;
}) {
	const SelectedIcon = getServiceIcon(value);

	return (
		<Popover>
			<PopoverTrigger asChild>
				<Button
					type="button"
					variant="outline"
					className="w-full justify-between"
				>
					<span className="flex items-center gap-2">
						<SelectedIcon className="size-4" />
						{value ?? "Padrão da categoria"}
					</span>
					<IconChevronDown className="size-4 text-muted-foreground" />
				</Button>
			</PopoverTrigger>
			<PopoverContent className="w-64">
				<div className="grid grid-cols-5 gap-1">
					{SERVICE_ICON_NAMES.map((name) => {
						const Icon = SERVICE_ICONS[name];
						return (
							<Button
								key={name}
								type="button"
								variant="ghost"
								size="icon"
								title={name}
								className={cn(value === name && "bg-accent")}
								onClick={() => onChange(name)}
							>
								<Icon className="size-4" />
							</Button>
						);
					})}
				</div>
			</PopoverContent>
		</Popover>
	);
}
