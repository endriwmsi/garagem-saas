import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2, Wrench } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useClientes } from "#/domain/clientes/hooks/use-clientes";
import { useValorHoraCentavos } from "#/domain/dashboard/hooks/use-configuracoes";
import { usePecas } from "#/domain/pecas/hooks/use-pecas";
import { useSeats } from "#/domain/seats/hooks/use-seats";
import { useServices } from "#/domain/servicos/hooks/use-services";
import { useVeiculosByCliente } from "#/domain/veiculos/hooks/use-veiculos";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import { formatCentsToBRL } from "#/shared/components/ui/currency-input";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "#/shared/components/ui/form";
import { Input } from "#/shared/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/shared/components/ui/select";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/shared/components/ui/table";
import { Textarea } from "#/shared/components/ui/textarea";
import {
	type CreateOrdemServicoInput,
	createOrdemServicoSchema,
} from "../schemas/ordem-servico";

function SectionHeading({
	icon: Icon,
	title,
	description,
}: {
	icon: React.ComponentType<{ className?: string }>;
	title: string;
	description?: string;
}) {
	return (
		<div className="flex items-center gap-2">
			<div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
				<Icon className="size-3.5" />
			</div>
			<div>
				<h2 className="text-sm font-medium">{title}</h2>
				{description && (
					<p className="text-xs text-muted-foreground">{description}</p>
				)}
			</div>
		</div>
	);
}

export function OrdemServicoForm({
	defaultValues,
	onSubmit,
	submitLabel,
}: {
	defaultValues: CreateOrdemServicoInput;
	onSubmit: (values: CreateOrdemServicoInput) => Promise<void>;
	submitLabel: string;
}) {
	const form = useForm<CreateOrdemServicoInput>({
		resolver: zodResolver(createOrdemServicoSchema),
		defaultValues,
	});

	const clienteId = form.watch("clienteId");
	const itensServico = form.watch("itensServico");
	const itensPeca = form.watch("itensPeca");

	const clientesQuery = useClientes({ search: "" });
	const veiculosQuery = useVeiculosByCliente(clienteId || undefined);
	const seatsQuery = useSeats();
	const servicosQuery = useServices();
	const pecasQuery = usePecas({ search: "" });
	const valorHoraQuery = useValorHoraCentavos();
	const valorHoraCentavos = valorHoraQuery.data ?? 0;

	const [selectedServicoId, setSelectedServicoId] = useState("");
	const [selectedServicoHoras, setSelectedServicoHoras] = useState("");
	const [selectedPecaId, setSelectedPecaId] = useState("");
	const [selectedPecaQtd, setSelectedPecaQtd] = useState(1);

	const servicosPorId = new Map(
		(servicosQuery.data ?? []).map((s) => [s.id, s]),
	);
	const pecasPorId = new Map((pecasQuery.data ?? []).map((p) => [p.id, p]));

	const totalServicos = itensServico.reduce((sum, item) => {
		const servico = servicosPorId.get(item.servicoId);
		return sum + (item.precoCentavos ?? servico?.basePriceInCents ?? 0);
	}, 0);
	const totalPecas = itensPeca.reduce((sum, item) => {
		const peca = pecasPorId.get(item.pecaId);
		return sum + (peca?.precoVendaCentavos ?? 0) * item.quantidade;
	}, 0);

	function addServico() {
		if (!selectedServicoId) return;
		if (itensServico.some((item) => item.servicoId === selectedServicoId)) {
			toast.error("Este serviço já foi adicionado.");
			return;
		}

		const horas = Number(selectedServicoHoras.replace(",", "."));
		const cobradoPorTempo = selectedServicoHoras.trim() !== "" && horas > 0;

		if (cobradoPorTempo && valorHoraCentavos <= 0) {
			toast.error(
				"Valor da hora trabalhada não configurado — defina em Configurações > Instalação.",
			);
			return;
		}

		form.setValue("itensServico", [
			...itensServico,
			cobradoPorTempo
				? {
						servicoId: selectedServicoId,
						minutosTrabalhados: Math.round(horas * 60),
						precoCentavos: Math.round(horas * valorHoraCentavos),
					}
				: { servicoId: selectedServicoId },
		]);
		setSelectedServicoId("");
		setSelectedServicoHoras("");
	}

	function removeServico(servicoId: string) {
		form.setValue(
			"itensServico",
			itensServico.filter((item) => item.servicoId !== servicoId),
		);
	}

	function addPeca() {
		if (!selectedPecaId || selectedPecaQtd < 1) return;
		if (itensPeca.some((item) => item.pecaId === selectedPecaId)) {
			toast.error("Esta peça já foi adicionada.");
			return;
		}
		form.setValue("itensPeca", [
			...itensPeca,
			{ pecaId: selectedPecaId, quantidade: selectedPecaQtd },
		]);
		setSelectedPecaId("");
		setSelectedPecaQtd(1);
	}

	function removePeca(pecaId: string) {
		form.setValue(
			"itensPeca",
			itensPeca.filter((item) => item.pecaId !== pecaId),
		);
	}

	async function handleSubmit(values: CreateOrdemServicoInput) {
		try {
			await onSubmit(values);
			toast.success("Ordem de serviço salva.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao salvar a OS.",
			);
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
				<section className="space-y-3">
					<SectionHeading
						icon={Wrench}
						title="Cliente e veículo"
						description="Entrada do veículo e mecânico responsável."
					/>

					<div className="grid grid-cols-2 gap-3 rounded-lg border p-4">
						<FormField
							control={form.control}
							name="clienteId"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Cliente</FormLabel>
									<Select
										onValueChange={(value) => {
											field.onChange(value);
											form.setValue("veiculoId", "");
										}}
										value={field.value}
									>
										<FormControl>
											<SelectTrigger className="w-full">
												<SelectValue placeholder="Selecione" />
											</SelectTrigger>
										</FormControl>
										<SelectContent>
											{clientesQuery.data?.map((cliente) => (
												<SelectItem key={cliente.id} value={cliente.id}>
													{cliente.nome}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="veiculoId"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Veículo</FormLabel>
									<Select
										onValueChange={field.onChange}
										value={field.value}
										disabled={!clienteId}
									>
										<FormControl>
											<SelectTrigger className="w-full">
												<SelectValue placeholder="Selecione" />
											</SelectTrigger>
										</FormControl>
										<SelectContent>
											{veiculosQuery.data?.map((veiculo) => (
												<SelectItem key={veiculo.id} value={veiculo.id}>
													{veiculo.placa} — {veiculo.modelo}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="mecanicoResponsavelId"
							render={({ field }) => (
								<FormItem>
									<FormLabel>
										Mecânico responsável (opcional — deixe em branco para
										atribuição automática)
									</FormLabel>
									<Select onValueChange={field.onChange} value={field.value}>
										<FormControl>
											<SelectTrigger className="w-full">
												<SelectValue placeholder="Atribuir automaticamente" />
											</SelectTrigger>
										</FormControl>
										<SelectContent>
											{seatsQuery.data?.seats
												.filter(
													(seat) =>
														seat.roleName === "Mecânico" && seat.funcionarioId,
												)
												.map((seat) => (
													<SelectItem
														key={seat.funcionarioId}
														value={seat.funcionarioId as string}
													>
														{seat.name}
													</SelectItem>
												))}
										</SelectContent>
									</Select>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="prazoEstimado"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Prazo estimado (opcional)</FormLabel>
									<FormControl>
										<Input type="date" {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
					</div>
				</section>

				<section className="space-y-3">
					<SectionHeading
						icon={Wrench}
						title="Diagnóstico e orçamento"
						description="O que aconteceu, o que precisa ser feito e o resumo pro cliente aprovar."
					/>

					<div className="grid grid-cols-1 gap-3 rounded-lg border p-4">
						<FormField
							control={form.control}
							name="diagnostico"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Diagnóstico (uso interno)</FormLabel>
									<FormControl>
										<Textarea
											className="min-h-20"
											placeholder="O que aconteceu, peças com problema, o que precisa trocar..."
											{...field}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="descricaoAprovacao"
							render={({ field }) => (
								<FormItem>
									<FormLabel>
										Descrição de pré-aprovação (pro cliente)
									</FormLabel>
									<FormControl>
										<Textarea
											className="min-h-20"
											placeholder="Resumo do problema, o que será feito e os custos — base da mensagem de WhatsApp."
											{...field}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
					</div>
				</section>

				<section className="space-y-3">
					<SectionHeading
						icon={Wrench}
						title="Itens de serviço"
						description={
							valorHoraCentavos > 0
								? `Hora trabalhada: ${formatCentsToBRL(valorHoraCentavos)} — preencha "Horas" pra calcular o preço automaticamente.`
								: undefined
						}
					/>

					<div className="flex items-end gap-3 rounded-lg border p-4">
						<div className="flex-1 space-y-1">
							<span className="text-sm font-medium">Serviço</span>
							<Select
								value={selectedServicoId}
								onValueChange={setSelectedServicoId}
							>
								<SelectTrigger className="w-full">
									<SelectValue placeholder="Selecione um serviço" />
								</SelectTrigger>
								<SelectContent>
									{servicosQuery.data?.map((servico) => (
										<SelectItem key={servico.id} value={servico.id}>
											{servico.title} —{" "}
											{formatCentsToBRL(servico.basePriceInCents)}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="w-32 space-y-1">
							<span className="text-sm font-medium">Horas (opcional)</span>
							<Input
								type="text"
								inputMode="decimal"
								placeholder="Ex.: 1,5"
								value={selectedServicoHoras}
								onChange={(event) =>
									setSelectedServicoHoras(event.target.value)
								}
							/>
						</div>
						<Button type="button" variant="outline" onClick={addServico}>
							Adicionar
						</Button>
					</div>

					{itensServico.length > 0 && (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Serviço</TableHead>
									<TableHead className="text-right">Preço</TableHead>
									<TableHead />
								</TableRow>
							</TableHeader>
							<TableBody>
								{itensServico.map((item) => {
									const servico = servicosPorId.get(item.servicoId);
									return (
										<TableRow key={item.servicoId}>
											<TableCell>
												{servico?.title ?? item.servicoId}
												{item.minutosTrabalhados && (
													<Badge variant="outline" className="ml-2">
														{(item.minutosTrabalhados / 60).toLocaleString(
															"pt-BR",
															{ maximumFractionDigits: 2 },
														)}
														h
													</Badge>
												)}
											</TableCell>
											<TableCell className="text-right">
												{formatCentsToBRL(
													item.precoCentavos ?? servico?.basePriceInCents ?? 0,
												)}
											</TableCell>
											<TableCell className="text-right">
												<Button
													type="button"
													variant="ghost"
													size="icon-sm"
													onClick={() => removeServico(item.servicoId)}
												>
													<Trash2 className="size-4 text-red-600 dark:text-red-400" />
												</Button>
											</TableCell>
										</TableRow>
									);
								})}
							</TableBody>
						</Table>
					)}
				</section>

				<section className="space-y-3">
					<SectionHeading
						icon={Wrench}
						title="Peças"
						description="Preço já com a margem aplicada — nunca o custo."
					/>

					<div className="flex items-end gap-3 rounded-lg border p-4">
						<div className="flex-1 space-y-1">
							<span className="text-sm font-medium">Peça</span>
							<Select value={selectedPecaId} onValueChange={setSelectedPecaId}>
								<SelectTrigger className="w-full">
									<SelectValue placeholder="Selecione uma peça" />
								</SelectTrigger>
								<SelectContent>
									{pecasQuery.data?.map((peca) => (
										<SelectItem key={peca.id} value={peca.id}>
											{peca.nome} — {formatCentsToBRL(peca.precoVendaCentavos)}{" "}
											(saldo: {peca.saldo})
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="w-24 space-y-1">
							<span className="text-sm font-medium">Qtd.</span>
							<Input
								type="number"
								min={1}
								value={selectedPecaQtd}
								onChange={(event) =>
									setSelectedPecaQtd(Number(event.target.value))
								}
							/>
						</div>
						<Button type="button" variant="outline" onClick={addPeca}>
							Adicionar
						</Button>
					</div>

					{itensPeca.length > 0 && (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Peça</TableHead>
									<TableHead className="text-center">Qtd.</TableHead>
									<TableHead className="text-right">Preço</TableHead>
									<TableHead />
								</TableRow>
							</TableHeader>
							<TableBody>
								{itensPeca.map((item) => {
									const peca = pecasPorId.get(item.pecaId);
									return (
										<TableRow key={item.pecaId}>
											<TableCell>{peca?.nome ?? item.pecaId}</TableCell>
											<TableCell className="text-center">
												{item.quantidade}
											</TableCell>
											<TableCell className="text-right">
												{formatCentsToBRL(
													(peca?.precoVendaCentavos ?? 0) * item.quantidade,
												)}
											</TableCell>
											<TableCell className="text-right">
												<Button
													type="button"
													variant="ghost"
													size="icon-sm"
													onClick={() => removePeca(item.pecaId)}
												>
													<Trash2 className="size-4 text-red-600 dark:text-red-400" />
												</Button>
											</TableCell>
										</TableRow>
									);
								})}
							</TableBody>
						</Table>
					)}
				</section>

				<div className="flex items-center justify-between rounded-md border bg-muted/40 px-4 py-3">
					<span className="text-sm text-muted-foreground">Valor total</span>
					<Badge variant="outline" className="text-base">
						{formatCentsToBRL(totalServicos + totalPecas)}
					</Badge>
				</div>

				<div className="flex justify-end border-t pt-4">
					<Button type="submit" disabled={form.formState.isSubmitting}>
						{submitLabel}
					</Button>
				</div>
			</form>
		</Form>
	);
}
