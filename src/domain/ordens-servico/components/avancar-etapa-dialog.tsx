import { useState } from "react";
import { toast } from "sonner";
import { Button } from "#/shared/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "#/shared/components/ui/dialog";
import { Input } from "#/shared/components/ui/input";
import { useAvancarEtapaKiosk } from "../hooks/use-ordens-servico";

export function AvancarEtapaDialog({
	ordemServicoId,
	funcionarioId,
	proximoEstagioNome,
}: {
	ordemServicoId: string;
	funcionarioId: string;
	proximoEstagioNome: string;
}) {
	const [open, setOpen] = useState(false);
	const [pin, setPin] = useState("");
	const avancarEtapa = useAvancarEtapaKiosk();

	async function handleConfirmar() {
		try {
			await avancarEtapa.mutateAsync({ ordemServicoId, funcionarioId, pin });
			toast.success(`Movida para "${proximoEstagioNome}".`);
			setPin("");
			setOpen(false);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "PIN inválido.");
		}
	}

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				if (!next) setPin("");
			}}
		>
			<DialogTrigger asChild>
				<Button size="sm">Avançar para "{proximoEstagioNome}"</Button>
			</DialogTrigger>
			<DialogContent className="max-w-xs">
				<DialogHeader>
					<DialogTitle>Confirme seu PIN</DialogTitle>
				</DialogHeader>
				<Input
					autoFocus
					inputMode="numeric"
					maxLength={6}
					placeholder="••••"
					className="text-center text-2xl tracking-widest"
					value={pin}
					onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
					onKeyDown={(e) => {
						if (e.key === "Enter") handleConfirmar();
					}}
				/>
				<DialogFooter>
					<Button
						onClick={handleConfirmar}
						disabled={pin.length < 4 || avancarEtapa.isPending}
						className="w-full"
					>
						Confirmar
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
