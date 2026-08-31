// Beep gerado via Web Audio API — sem asset de áudio pra não depender de
// licença/arquivo externo. `AudioContext` reaproveitado entre chamadas
// porque navegador limita quantos contextos ficam abertos.
let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
	if (typeof window === "undefined") return null;
	if (!audioContext) {
		const Ctor =
			window.AudioContext ||
			(window as unknown as { webkitAudioContext?: typeof AudioContext })
				.webkitAudioContext;
		if (!Ctor) return null;
		audioContext = new Ctor();
	}
	return audioContext;
}

export function playNotificationSound() {
	const ctx = getAudioContext();
	if (!ctx) return;

	try {
		if (ctx.state === "suspended") void ctx.resume();

		const now = ctx.currentTime;
		const frequencies = [880, 1175];

		for (const [index, frequency] of frequencies.entries()) {
			const oscillator = ctx.createOscillator();
			const gain = ctx.createGain();
			oscillator.type = "sine";
			oscillator.frequency.value = frequency;

			const start = now + index * 0.12;
			const end = start + 0.16;
			gain.gain.setValueAtTime(0, start);
			gain.gain.linearRampToValueAtTime(0.15, start + 0.02);
			gain.gain.exponentialRampToValueAtTime(0.001, end);

			oscillator.connect(gain);
			gain.connect(ctx.destination);
			oscillator.start(start);
			oscillator.stop(end);
		}
	} catch {
		// Autoplay bloqueado ou API indisponível — falha silenciosa, não é crítico.
	}
}
