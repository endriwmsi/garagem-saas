import { useRef, useState } from "react";
import { Button } from "#/shared/components/ui/button";

interface SignaturePadProps {
	onConfirm: (pngBlob: Blob) => void;
	disabled?: boolean;
}

// Canvas simples de assinatura (ponteiro/touch) — sem lib externa, exporta
// PNG via `canvas.toBlob` direto (seção 5.6: assinatura é um PNG no S3).
export function SignaturePad({ onConfirm, disabled }: SignaturePadProps) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const drawing = useRef(false);
	const [hasDrawn, setHasDrawn] = useState(false);

	function getContext() {
		return canvasRef.current?.getContext("2d") ?? null;
	}

	function pointerPosition(event: React.PointerEvent<HTMLCanvasElement>) {
		const rect = event.currentTarget.getBoundingClientRect();
		return { x: event.clientX - rect.left, y: event.clientY - rect.top };
	}

	function handlePointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
		if (disabled) return;
		drawing.current = true;
		const ctx = getContext();
		const { x, y } = pointerPosition(event);
		ctx?.beginPath();
		ctx?.moveTo(x, y);
		event.currentTarget.setPointerCapture(event.pointerId);
	}

	function handlePointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
		if (!drawing.current || disabled) return;
		const ctx = getContext();
		if (!ctx) return;
		const { x, y } = pointerPosition(event);
		ctx.lineWidth = 2;
		ctx.lineCap = "round";
		ctx.strokeStyle = "#111827";
		ctx.lineTo(x, y);
		ctx.stroke();
		setHasDrawn(true);
	}

	function handlePointerUp() {
		drawing.current = false;
	}

	function handleClear() {
		const canvas = canvasRef.current;
		const ctx = getContext();
		if (!canvas || !ctx) return;
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		setHasDrawn(false);
	}

	function handleConfirm() {
		const canvas = canvasRef.current;
		if (!canvas) return;
		canvas.toBlob((blob) => {
			if (blob) onConfirm(blob);
		}, "image/png");
	}

	return (
		<div className="space-y-3">
			<canvas
				ref={canvasRef}
				width={500}
				height={200}
				className="w-full touch-none rounded-md border bg-white"
				onPointerDown={handlePointerDown}
				onPointerMove={handlePointerMove}
				onPointerUp={handlePointerUp}
				onPointerLeave={handlePointerUp}
			/>
			<div className="flex gap-2">
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={handleClear}
					disabled={disabled}
				>
					Limpar
				</Button>
				<Button
					type="button"
					size="sm"
					onClick={handleConfirm}
					disabled={disabled || !hasDrawn}
				>
					Confirmar assinatura
				</Button>
			</div>
		</div>
	);
}
