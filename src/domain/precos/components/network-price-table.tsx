import { Link } from "@tanstack/react-router";
import type { ColumnDef, RowSelectionState } from "@tanstack/react-table";
import { Check } from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "#/shared/components/ui/alert-dialog";
import { Button } from "#/shared/components/ui/button";
import { Checkbox } from "#/shared/components/ui/checkbox";
import {
	CurrencyInput,
	formatCentsToBRL,
} from "#/shared/components/ui/currency-input";
import { DataTable } from "#/shared/components/ui/data-table";
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "#/shared/components/ui/dialog";
import { Input } from "#/shared/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/shared/components/ui/select";

export interface NetworkPriceRow {
	userId: string;
	name: string;
	email: string;
	costPriceInCents: number;
	resalePriceInCents: number;
	isConfigured: boolean;
}

export interface BulkPriceResult {
	succeeded: string[];
	failed: { userId: string; reason: string }[];
}

type PriceField = "cost" | "resale";

interface NetworkPriceTableProps {
	services: { id: string; title: string }[];
	serviceId: string | undefined;
	onServiceChange: (serviceId: string) => void;
	rows: NetworkPriceRow[] | undefined;
	isLoading: boolean;
	error?: Error | null;
	onSaveOne: (
		userId: string,
		field: PriceField,
		valueInCents: number,
	) => Promise<void>;
	onSaveBulk: (
		userIds: string[],
		field: PriceField,
		valueInCents: number,
	) => Promise<BulkPriceResult>;
	emptyMessage?: string;
	// "resale" (tela admin `/gerenciar-rede`, uso legado): edita só
	// `resalePriceInCents` do próprio usuário da linha.
	// "cost" (tela member `/minha-rede`): um member NUNCA vê nem define o
	// preço de revenda de quem ele indicou (decisão do indicado, via a
	// própria tela dele) — só o CUSTO que cada indicado direto paga,
	// específico por linha/indicado; a coluna "Revenda" nem aparece nesse modo.
	// "both" (tela admin `/gerenciar-rede`): seat/admin edita tanto custo
	// quanto revenda de qualquer usuário, cada coluna com seu próprio salvar
	// inline (não dependem uma da outra).
	editableField?: "resale" | "cost" | "both";
	// Trava toda edição mesmo com editableField="cost"/"both" — usado quando o
	// plano do member não permite gerenciar preço de indicados. A coluna de
	// custo vira só leitura, seleção/ações/edição em lote somem.
	locked?: boolean;
}

const FIELD_LABEL: Record<PriceField, string> = {
	cost: "Custo",
	resale: "Preço de revenda",
};

// Tabela de preço de revenda por usuário, reaproveitada em `/gerenciar-rede`
// (admin, qualquer member) e `/minha-rede` (member, só os próprios indicados
// diretos) — a diferença entre as duas telas é quem alimenta `rows`,
// `onSaveOne`/`onSaveBulk` (autorização já resolvida no servidor) e qual(is)
// coluna(s) são editáveis (`editableField`). Colunas não-editáveis ficam só
// leitura; edição é individual (input + botão por linha) ou em lote
// (seleciona várias linhas e aplica o mesmo valor pra todas de uma vez).
export function NetworkPriceTable({
	services,
	serviceId,
	onServiceChange,
	rows,
	isLoading,
	error,
	onSaveOne,
	onSaveBulk,
	emptyMessage = "Nenhum usuário encontrado.",
	editableField = "resale",
	locked = false,
}: NetworkPriceTableProps) {
	const fieldLabel =
		FIELD_LABEL[editableField === "both" ? "cost" : editableField];
	const [drafts, setDrafts] = useState<
		Record<string, Partial<Record<PriceField, number>>>
	>({});
	const [savingCell, setSavingCell] = useState<{
		userId: string;
		field: PriceField;
	} | null>(null);
	const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
	const [bulkField, setBulkField] = useState<PriceField>(
		editableField === "resale" ? "resale" : "cost",
	);
	const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
	const [bulkDraftCents, setBulkDraftCents] = useState<number | undefined>();
	const [bulkSaving, setBulkSaving] = useState(false);
	const [page, setPage] = useState(1);
	const [pageSize, setPageSize] = useState(10);
	const [search, setSearch] = useState("");
	// Mudar a revenda de alguém muda, na prática, o custo dos indicados
	// diretos dele; se for menor do que o indicador já usa, a comissão dele
	// quebra. Sem essa confirmação o admin sobrescreve sem perceber o efeito
	// colateral. Editar o CUSTO diretamente não cascateia da mesma forma
	// (nunca abaixa a revenda que o indicado já cobra dos descendentes dele),
	// por isso só a revenda passa por aqui.
	const [confirmResaleChange, setConfirmResaleChange] = useState<
		| { kind: "one"; userId: string; valueInCents: number }
		| { kind: "bulk"; valueInCents: number }
		| null
	>(null);

	const selectedIds = Object.keys(rowSelection).filter(
		(id) => rowSelection[id],
	);

	const normalizedSearch = search.trim().toLowerCase();
	const filteredRows = normalizedSearch
		? (rows ?? []).filter(
				(row) =>
					row.name.toLowerCase().includes(normalizedSearch) ||
					row.email.toLowerCase().includes(normalizedSearch),
			)
		: (rows ?? []);

	const totalCount = filteredRows.length;
	const paginatedRows = filteredRows.slice(
		(page - 1) * pageSize,
		page * pageSize,
	);

	function clearDraft(userId: string, field: PriceField) {
		setDrafts((prev) => {
			const next = { ...prev };
			const forUser = { ...next[userId] };
			delete forUser[field];
			if (Object.keys(forUser).length === 0) {
				delete next[userId];
			} else {
				next[userId] = forUser;
			}
			return next;
		});
	}

	async function handleSaveOne(
		userId: string,
		field: PriceField,
		valueInCents: number,
	) {
		setSavingCell({ userId, field });
		try {
			await onSaveOne(userId, field, valueInCents);
			toast.success(`${FIELD_LABEL[field]} atualizado.`);
			clearDraft(userId, field);
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao salvar o preço.",
			);
		} finally {
			setSavingCell(null);
		}
	}

	// `flexRender` do tanstack-table trata `columnDef.cell` como *tipo* de
	// componente React — se essa função trocar de identidade entre renders
	// (como acontecia com `columns` recriado inline a cada tecla digitada), o
	// React desmonta e remonta a célula inteira, derrubando o foco do input a
	// cada keystroke (só funcionava colando o valor inteiro de uma vez). Por
	// isso `columns` é memoizado com deps vazias e lê `drafts`/`savingCell`
	// via ref ("latest ref"), nunca via closure direta do state.
	const draftsRef = useRef(drafts);
	draftsRef.current = drafts;
	const savingCellRef = useRef(savingCell);
	savingCellRef.current = savingCell;
	const handleSaveOneRef = useRef(handleSaveOne);
	handleSaveOneRef.current = handleSaveOne;

	const handleDraftChange = useCallback(
		(userId: string, field: PriceField, cents: number) => {
			setDrafts((prev) => ({
				...prev,
				[userId]: { ...prev[userId], [field]: cents },
			}));
		},
		[],
	);

	async function handleSaveBulk() {
		if (bulkDraftCents === undefined) return;

		setBulkSaving(true);
		try {
			const result = await onSaveBulk(selectedIds, bulkField, bulkDraftCents);

			if (result.failed.length > 0) {
				toast.warning(
					`${result.succeeded.length} atualizado(s), ${result.failed.length} falharam. ${result.failed[0].reason}`,
				);
			} else {
				const noun = bulkField === "cost" ? "custo(s)" : "preço(s)";
				toast.success(`${result.succeeded.length} ${noun} atualizado(s).`);
			}

			setDrafts((prev) => {
				const next = { ...prev };
				for (const userId of result.succeeded)
					clearDraftIn(next, userId, bulkField);
				return next;
			});
			setRowSelection({});
			setBulkDialogOpen(false);
			setBulkDraftCents(undefined);
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao aplicar em lote.",
			);
		} finally {
			setBulkSaving(false);
		}
	}

	function clearDraftIn(
		draftMap: Record<string, Partial<Record<PriceField, number>>>,
		userId: string,
		field: PriceField,
	) {
		const forUser = { ...draftMap[userId] };
		delete forUser[field];
		if (Object.keys(forUser).length === 0) {
			delete draftMap[userId];
		} else {
			draftMap[userId] = forUser;
		}
	}

	function openBulkDialog(field: PriceField) {
		setBulkField(field);
		setBulkDialogOpen(true);
	}

	const columns = useMemo<ColumnDef<NetworkPriceRow>[]>(() => {
		const cols: ColumnDef<NetworkPriceRow>[] = [];

		if (!locked) {
			cols.push({
				id: "select",
				header: ({ table }) => (
					<Checkbox
						checked={
							table.getIsAllPageRowsSelected() ||
							(table.getIsSomePageRowsSelected() && "indeterminate")
						}
						onCheckedChange={(value) =>
							table.toggleAllPageRowsSelected(!!value)
						}
						aria-label="Selecionar todos"
					/>
				),
				cell: ({ row }) => (
					<Checkbox
						checked={row.getIsSelected()}
						onCheckedChange={(value) => row.toggleSelected(!!value)}
						aria-label="Selecionar usuário"
					/>
				),
			});
		}

		cols.push(
			{ accessorKey: "name", header: "Nome" },
			{ accessorKey: "email", header: "Email" },
			{
				id: "cost",
				header: "Custo",
				cell: ({ row }) => {
					if (
						locked ||
						(editableField !== "cost" && editableField !== "both")
					) {
						return formatCentsToBRL(row.original.costPriceInCents);
					}
					const draft = draftsRef.current[row.original.userId]?.cost;
					const value = draft ?? row.original.costPriceInCents;
					const inlineSave = editableField === "both";
					const isSaving =
						savingCellRef.current?.userId === row.original.userId &&
						savingCellRef.current?.field === "cost";
					return (
						<div className="flex items-center gap-1">
							<CurrencyInput
								className="w-36"
								value={value}
								onChange={(cents) =>
									handleDraftChange(row.original.userId, "cost", cents)
								}
							/>
							{inlineSave && (
								<Button
									type="button"
									size="icon-sm"
									variant="outline"
									disabled={draft === undefined || isSaving}
									onClick={() =>
										handleSaveOneRef.current(
											row.original.userId,
											"cost",
											draft as number,
										)
									}
									aria-label="Salvar custo"
								>
									<Check />
								</Button>
							)}
						</div>
					);
				},
			},
		);

		// Um member nunca vê o preço de revenda de quem ele indicou — só o
		// custo que cobra dele (coluna acima). Só admin (`editableField ===
		// "resale"` ou `"both"`) vê e edita essa coluna.
		if (!locked && (editableField === "resale" || editableField === "both")) {
			cols.push({
				id: "resale",
				header: "Revenda",
				cell: ({ row }) => {
					const draft = draftsRef.current[row.original.userId]?.resale;
					const value = draft ?? row.original.resalePriceInCents;
					const inlineSave = editableField === "both";
					const isSaving =
						savingCellRef.current?.userId === row.original.userId &&
						savingCellRef.current?.field === "resale";
					return (
						<div className="flex items-center gap-1">
							<CurrencyInput
								className="w-36"
								value={value}
								onChange={(cents) =>
									handleDraftChange(row.original.userId, "resale", cents)
								}
							/>
							{inlineSave && (
								<Button
									type="button"
									size="icon-sm"
									variant="outline"
									disabled={draft === undefined || isSaving}
									onClick={() => {
										setConfirmResaleChange({
											kind: "one",
											userId: row.original.userId,
											valueInCents: draft as number,
										});
									}}
									aria-label="Salvar revenda"
								>
									<Check />
								</Button>
							)}
						</div>
					);
				},
			});
		}

		// No modo "both" cada coluna já salva a si mesma inline — não precisa
		// de uma coluna de ações separada (que só faz sentido quando existe
		// um único campo editável por linha).
		if (!locked && editableField !== "both") {
			cols.push({
				id: "actions",
				header: "",
				cell: ({ row }) => {
					const draft =
						draftsRef.current[row.original.userId]?.[
							editableField as PriceField
						];
					return (
						<Button
							size="sm"
							disabled={
								draft === undefined ||
								savingCellRef.current?.userId === row.original.userId
							}
							onClick={() => {
								const value = draft as number;
								if (editableField === "resale") {
									setConfirmResaleChange({
										kind: "one",
										userId: row.original.userId,
										valueInCents: value,
									});
									return;
								}
								handleSaveOneRef.current(
									row.original.userId,
									editableField as PriceField,
									value,
								);
							}}
						>
							Salvar
						</Button>
					);
				},
			});
		}

		return cols;
	}, [handleDraftChange, editableField, locked]);

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap gap-4">
				<div className="w-64 space-y-1">
					<span className="text-sm font-medium">Serviço</span>
					<Select value={serviceId} onValueChange={onServiceChange}>
						<SelectTrigger className="w-full">
							<SelectValue placeholder="Selecione um serviço" />
						</SelectTrigger>
						<SelectContent>
							{services.map((service) => (
								<SelectItem key={service.id} value={service.id}>
									{service.title}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>

				<div className="w-64 space-y-1">
					<span className="text-sm font-medium">Usuário</span>
					<Input
						className="h-9.5"
						placeholder="Buscar por nome ou email"
						value={search}
						onChange={(event) => {
							setSearch(event.target.value);
							setPage(1);
						}}
					/>
				</div>
			</div>

			{locked && (
				<div className="flex flex-col gap-2 rounded-md border border-primary/30 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
					<p className="text-sm text-muted-foreground">
						Seu plano atual não permite definir o custo dos seus indicados
						diretos. Eles pagam o preço base do serviço até você fazer upgrade.
					</p>
					<Button asChild size="sm">
						<Link to="/configuracoes" search={{ tab: "assinatura" }}>
							Ver planos
						</Link>
					</Button>
				</div>
			)}

			{error && (
				<p className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive">
					Falha ao carregar os preços: {error.message}
				</p>
			)}

			{!locked && selectedIds.length > 0 && (
				<div className="flex items-center justify-between rounded-md border bg-muted/40 px-4 py-2">
					<span className="text-sm font-medium">
						{selectedIds.length} usuário(s) selecionado(s)
					</span>
					{editableField === "both" ? (
						<div className="flex gap-2">
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={() => openBulkDialog("cost")}
							>
								Definir custo em lote
							</Button>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={() => openBulkDialog("resale")}
							>
								Definir revenda em lote
							</Button>
						</div>
					) : (
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() => openBulkDialog(editableField as PriceField)}
						>
							Definir {fieldLabel.toLowerCase()} em lote
						</Button>
					)}
				</div>
			)}

			{serviceId ? (
				<DataTable
					columns={columns}
					data={paginatedRows}
					emptyMessage={isLoading ? "Carregando..." : emptyMessage}
					getRowId={(row) => row.userId}
					rowSelection={rowSelection}
					onRowSelectionChange={setRowSelection}
					pagination={{
						page,
						pageSize,
						totalCount,
						onPageChange: setPage,
						onPageSizeChange: (size) => {
							setPageSize(size);
							setPage(1);
						},
					}}
				/>
			) : (
				<p className="py-6 text-center text-sm text-muted-foreground">
					Selecione um serviço para ver os preços.
				</p>
			)}

			<Dialog
				open={bulkDialogOpen}
				onOpenChange={(open) => {
					if (!open) setBulkDraftCents(undefined);
					setBulkDialogOpen(open);
				}}
			>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>
							Definir {FIELD_LABEL[bulkField].toLowerCase()} para{" "}
							{selectedIds.length} usuário(s)
						</DialogTitle>
					</DialogHeader>
					<div className="space-y-1">
						<span className="text-sm font-medium">
							Novo {FIELD_LABEL[bulkField].toLowerCase()}
						</span>
						<CurrencyInput
							value={bulkDraftCents}
							onChange={setBulkDraftCents}
						/>
					</div>
					<DialogFooter>
						<Button
							variant="outline"
							onClick={() => setBulkDialogOpen(false)}
							disabled={bulkSaving}
						>
							Cancelar
						</Button>
						<Button
							onClick={() => {
								if (bulkDraftCents === undefined) return;
								if (bulkField === "resale") {
									setConfirmResaleChange({
										kind: "bulk",
										valueInCents: bulkDraftCents,
									});
									return;
								}
								handleSaveBulk();
							}}
							disabled={bulkDraftCents === undefined || bulkSaving}
						>
							{bulkSaving ? "Aplicando…" : "Aplicar"}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			<AlertDialog
				open={confirmResaleChange !== null}
				onOpenChange={(open) => {
					if (!open) setConfirmResaleChange(null);
				}}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle className="text-destructive">
							Isso pode quebrar comissões
						</AlertDialogTitle>
					</AlertDialogHeader>
					<AlertDialogDescription>
						Mudar o preço de revenda de{" "}
						{confirmResaleChange?.kind === "bulk"
							? `${selectedIds.length} usuário(s)`
							: "um usuário"}{" "}
						muda, na prática, o custo que os indicados diretos dele pagam. Se o
						novo valor for menor do que o indicador já configurou pra algum
						indicado, a comissão dele nessa cadeia cai ou some — e ele pode
						ficar no prejuízo se já revendeu esse serviço contando com o valor
						antigo.{" "}
					</AlertDialogDescription>
					<strong className="text-foreground">
						Essa mudança é feita por sua conta e risco.
					</strong>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancelar</AlertDialogCancel>
						<AlertDialogAction
							className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
							onClick={(event) => {
								event.preventDefault();
								if (!confirmResaleChange) return;
								if (confirmResaleChange.kind === "one") {
									handleSaveOneRef.current(
										confirmResaleChange.userId,
										"resale",
										confirmResaleChange.valueInCents,
									);
								} else {
									handleSaveBulk();
								}
								setConfirmResaleChange(null);
							}}
						>
							Entendo o risco, alterar mesmo assim
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}
