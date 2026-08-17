import { MoreHorizontal } from "lucide-react";
import { Button } from "#/shared/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "#/shared/components/ui/dropdown-menu";
import type { Ficha } from "./ficha-columns";
import { CUSTOMER_STATUS_LABEL } from "./ficha-columns";

export function FichaRowActions({
	ficha,
	onChangeStatus,
}: {
	ficha: Ficha;
	onChangeStatus: (customerId: string, status: string) => void;
}) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button variant="outline" size="icon" className="size-8">
					<MoreHorizontal className="size-4" />
					<span className="sr-only">Ações</span>
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				<DropdownMenuLabel>Status de baixa</DropdownMenuLabel>
				<DropdownMenuSeparator />
				<DropdownMenuRadioGroup
					value={ficha.status}
					onValueChange={(status) => onChangeStatus(ficha.id, status)}
				>
					{Object.entries(CUSTOMER_STATUS_LABEL).map(([value, label]) => (
						<DropdownMenuRadioItem key={value} value={value}>
							{label}
						</DropdownMenuRadioItem>
					))}
				</DropdownMenuRadioGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
