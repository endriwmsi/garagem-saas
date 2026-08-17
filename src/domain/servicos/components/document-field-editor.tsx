import { useEffect, useRef, useState } from "react";
import { Button } from "#/shared/components/ui/button";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/shared/components/ui/select";
import type {
	DocumentFieldPosition,
	SignatureFieldPosition,
} from "../schemas/service";

const SIGNATURE_KEY = "__signature__";

type Box = {
	key: string;
	label: string;
	page: number;
	xPct: number;
	yPct: number;
	widthPct: number;
	heightPct: number;
};

const DEFAULT_SIGNATURE_BOX = {
	xPct: 0.36,
	yPct: 0.85,
	widthPct: 0.28,
	heightPct: 0.08,
};

const DEFAULT_FIELD_BOX = {
	xPct: 0.1,
	yPct: 0.1,
	widthPct: 0.3,
	heightPct: 0.05,
};

function clamp(value: number, min: number, max: number) {
	return Math.min(max, Math.max(min, value));
}

interface DocumentFieldEditorProps {
	templateUrl: string;
	serviceFields: { id: string; label: string }[];
	signaturePosition: SignatureFieldPosition | null;
	fieldPositions: DocumentFieldPosition[];
	onSave: (data: {
		signaturePosition: SignatureFieldPosition;
		fieldPositions: DocumentFieldPosition[];
	}) => Promise<void>;
	isSaving?: boolean;
}

// Preview do PDF renderizado em canvas via pdfjs-dist (client-only —
// importado dentro do useEffect para não rodar durante o SSR da rota), com
// uma caixa arrastável para a assinatura (obrigatória) e uma por form_field
// que o seat optar por incluir no documento (opcionais — seção 5.6-bis).
// Todas as posições em percentuais da página, não pixels: independem da
// escala em que o preview foi renderizado e da resolução do PDF final.
export function DocumentFieldEditor({
	templateUrl,
	serviceFields,
	signaturePosition,
	fieldPositions,
	onSave,
	isSaving,
}: DocumentFieldEditorProps) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const containerRef = useRef<HTMLDivElement>(null);
	const [numPages, setNumPages] = useState(1);
	const [page, setPage] = useState(signaturePosition?.page ?? 1);
	const [loading, setLoading] = useState(true);

	const [boxes, setBoxes] = useState<Box[]>(() => [
		{
			key: SIGNATURE_KEY,
			label: "Assinatura",
			page: signaturePosition?.page ?? 1,
			xPct: signaturePosition?.xPct ?? DEFAULT_SIGNATURE_BOX.xPct,
			yPct: signaturePosition?.yPct ?? DEFAULT_SIGNATURE_BOX.yPct,
			widthPct: signaturePosition?.widthPct ?? DEFAULT_SIGNATURE_BOX.widthPct,
			heightPct:
				signaturePosition?.heightPct ?? DEFAULT_SIGNATURE_BOX.heightPct,
		},
		...fieldPositions.map((fp) => ({
			key: fp.formFieldId,
			label:
				serviceFields.find((f) => f.id === fp.formFieldId)?.label ??
				"Campo removido",
			page: fp.page,
			xPct: fp.xPct,
			yPct: fp.yPct,
			widthPct: fp.widthPct,
			heightPct: fp.heightPct,
		})),
	]);

	const [draggingKey, setDraggingKey] = useState<string | null>(null);
	const [addFieldId, setAddFieldId] = useState<string>("");

	const addedFieldIds = new Set(
		boxes.filter((b) => b.key !== SIGNATURE_KEY).map((b) => b.key),
	);
	const availableFields = serviceFields.filter((f) => !addedFieldIds.has(f.id));

	useEffect(() => {
		let cancelled = false;
		setLoading(true);

		(async () => {
			const pdfjsLib = await import("pdfjs-dist");
			const workerUrl = (await import("pdfjs-dist/build/pdf.worker.mjs?url"))
				.default;
			pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

			const doc = await pdfjsLib.getDocument({ url: templateUrl }).promise;
			if (cancelled) return;
			setNumPages(doc.numPages);

			const pageIndex = Math.min(page, doc.numPages);
			const pdfPage = await doc.getPage(pageIndex);
			if (cancelled) return;

			const containerWidth = containerRef.current?.clientWidth ?? 700;
			const unscaledViewport = pdfPage.getViewport({ scale: 1 });
			const scale = containerWidth / unscaledViewport.width;
			const viewport = pdfPage.getViewport({ scale });

			const canvas = canvasRef.current;
			const context = canvas?.getContext("2d");
			if (!canvas || !context) return;

			canvas.width = viewport.width;
			canvas.height = viewport.height;
			await pdfPage.render({ canvasContext: context, viewport, canvas })
				.promise;

			if (!cancelled) setLoading(false);
		})();

		return () => {
			cancelled = true;
		};
	}, [templateUrl, page]);

	function updateBox(key: string, patch: Partial<Box>) {
		setBoxes((prev) =>
			prev.map((box) => (box.key === key ? { ...box, ...patch } : box)),
		);
	}

	function handlePointerDown(
		event: React.PointerEvent<HTMLDivElement>,
		key: string,
	) {
		event.currentTarget.setPointerCapture(event.pointerId);
		setDraggingKey(key);
	}

	function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
		if (!draggingKey || !containerRef.current) return;
		const box = boxes.find((b) => b.key === draggingKey);
		if (!box) return;
		const rect = containerRef.current.getBoundingClientRect();
		const xPct = clamp(
			(event.clientX - rect.left) / rect.width - box.widthPct / 2,
			0,
			1 - box.widthPct,
		);
		const yPct = clamp(
			(event.clientY - rect.top) / rect.height - box.heightPct / 2,
			0,
			1 - box.heightPct,
		);
		updateBox(draggingKey, { xPct, yPct });
	}

	function handlePointerUp() {
		setDraggingKey(null);
	}

	function handleAddField() {
		if (!addFieldId) return;
		const field = serviceFields.find((f) => f.id === addFieldId);
		if (!field) return;
		setBoxes((prev) => [
			...prev,
			{
				key: field.id,
				label: field.label,
				page,
				...DEFAULT_FIELD_BOX,
			},
		]);
		setAddFieldId("");
	}

	function handleRemoveField(key: string) {
		setBoxes((prev) => prev.filter((box) => box.key !== key));
	}

	async function handleSave() {
		const signatureBox = boxes.find((box) => box.key === SIGNATURE_KEY);
		if (!signatureBox) return;
		await onSave({
			signaturePosition: {
				page: signatureBox.page,
				xPct: signatureBox.xPct,
				yPct: signatureBox.yPct,
				widthPct: signatureBox.widthPct,
				heightPct: signatureBox.heightPct,
			},
			fieldPositions: boxes
				.filter((box) => box.key !== SIGNATURE_KEY)
				.map((box) => ({
					formFieldId: box.key,
					page: box.page,
					xPct: box.xPct,
					yPct: box.yPct,
					widthPct: box.widthPct,
					heightPct: box.heightPct,
				})),
		});
	}

	const visibleBoxes = boxes.filter((box) => box.page === page);

	return (
		<div className="space-y-3">
			<div className="flex flex-wrap items-center gap-2">
				{numPages > 1 && (
					<>
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={page <= 1}
							onClick={() => setPage((p) => p - 1)}
						>
							Página anterior
						</Button>
						<span className="text-sm text-muted-foreground">
							Página {page} de {numPages}
						</span>
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={page >= numPages}
							onClick={() => setPage((p) => p + 1)}
						>
							Próxima página
						</Button>
					</>
				)}
			</div>

			{availableFields.length > 0 && (
				<div className="flex items-center gap-2">
					<Select value={addFieldId} onValueChange={setAddFieldId}>
						<SelectTrigger className="w-56">
							<SelectValue placeholder="Adicionar campo ao documento" />
						</SelectTrigger>
						<SelectContent>
							{availableFields.map((field) => (
								<SelectItem key={field.id} value={field.id}>
									{field.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={!addFieldId}
						onClick={handleAddField}
					>
						Adicionar
					</Button>
				</div>
			)}

			<div
				ref={containerRef}
				className="relative w-full max-w-2xl overflow-hidden rounded-md border select-none"
				onPointerMove={handlePointerMove}
				onPointerUp={handlePointerUp}
			>
				<canvas ref={canvasRef} className="block h-auto w-full" />
				{loading && (
					<div className="absolute inset-0 flex items-center justify-center bg-background/60 text-sm text-muted-foreground">
						Carregando documento…
					</div>
				)}
				{!loading &&
					visibleBoxes.map((box) => (
						<div
							key={box.key}
							onPointerDown={(event) => handlePointerDown(event, box.key)}
							className={`absolute flex cursor-move items-center justify-center gap-1 rounded border-2 text-[10px] font-medium ${
								box.key === SIGNATURE_KEY
									? "border-primary bg-primary/20 text-primary"
									: "border-amber-500 bg-amber-500/20 text-amber-700 dark:text-amber-400"
							}`}
							style={{
								left: `${box.xPct * 100}%`,
								top: `${box.yPct * 100}%`,
								width: `${box.widthPct * 100}%`,
								height: `${box.heightPct * 100}%`,
							}}
						>
							<span className="truncate px-1">{box.label}</span>
							{box.key !== SIGNATURE_KEY && (
								<button
									type="button"
									onPointerDown={(event) => event.stopPropagation()}
									onClick={() => handleRemoveField(box.key)}
									className="shrink-0 rounded-full bg-background/80 px-1 leading-none"
								>
									×
								</button>
							)}
						</div>
					))}
			</div>

			<Button
				type="button"
				size="sm"
				disabled={isSaving || loading}
				onClick={handleSave}
			>
				{isSaving ? "Salvando…" : "Salvar posições"}
			</Button>
		</div>
	);
}
