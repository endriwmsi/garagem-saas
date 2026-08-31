import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { RefreshCwIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { authClient } from "#/core/auth/client";
import { OTP_ERROR_MESSAGES } from "#/domain/auth/lib/constants";
import {
	type VerifyEmailInput,
	verifyEmailSchema,
	verifyEmailSearchSchema,
} from "#/domain/auth/schemas/auth";
import { Button } from "#/shared/components/ui/button";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "#/shared/components/ui/form";
import {
	InputOTP,
	InputOTPGroup,
	InputOTPSeparator,
	InputOTPSlot,
} from "#/shared/components/ui/input-otp";

const RESEND_COOLDOWN_SECONDS = 30;

// Usada depois que `acceptInvitation` (convite de equipe) cria a conta —
// `requireEmailVerification: true` no Better Auth exige esse passo antes do
// primeiro login funcionar. Sem fluxo de auto-cadastro público no domínio
// novo, o único jeito de chegar aqui é via `/login` capturando o erro
// `EMAIL_NOT_VERIFIED`.
export const Route = createFileRoute("/(auth)/verify-email/")({
	validateSearch: verifyEmailSearchSchema,
	head: () => ({
		meta: [{ title: "Confirme seu e-mail — Garagem SaaS" }],
	}),
	component: VerifyEmailPage,
});

function VerifyEmailPage() {
	const { email } = Route.useSearch();
	const navigate = useNavigate();
	const [cooldown, setCooldown] = useState(0);

	const form = useForm<VerifyEmailInput>({
		resolver: zodResolver(verifyEmailSchema),
		defaultValues: { otp: "" },
	});

	useEffect(() => {
		if (cooldown <= 0) return;
		const id = setInterval(() => setCooldown((seconds) => seconds - 1), 1000);
		return () => clearInterval(id);
	}, [cooldown]);

	if (!email) {
		return (
			<div className="space-y-2 text-center">
				<h1 className="text-xl font-semibold">Link inválido</h1>
				<p className="text-sm text-muted-foreground">
					Não encontramos o e-mail para confirmar.
				</p>
				<Link to="/login" className="text-sm hover:underline block mt-4">
					Voltar para o login
				</Link>
			</div>
		);
	}

	async function onSubmit(values: VerifyEmailInput) {
		const { error } = await authClient.emailOtp.verifyEmail({
			email,
			otp: values.otp,
		});

		if (error) {
			const message =
				(error.code && OTP_ERROR_MESSAGES[error.code]) ||
				error.message ||
				"Não foi possível confirmar o código.";
			console.error(message);
			toast.error(message);
			form.resetField("otp");
			return;
		}

		toast.success("E-mail confirmado com sucesso.");
		await navigate({ to: "/dashboard" });
	}

	async function handleResend() {
		const { error } = await authClient.emailOtp.sendVerificationOtp({
			email,
			type: "email-verification",
		});

		if (error) {
			const message = error.message ?? "Não foi possível reenviar o código.";
			console.error(message);
			toast.error(message);
			return;
		}

		toast.success("Código reenviado para seu e-mail.");
		setCooldown(RESEND_COOLDOWN_SECONDS);
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
				<div className="space-y-1 text-center">
					<h1 className="text-xl font-semibold">Confirme seu e-mail</h1>
					<p className="text-sm text-muted-foreground">
						Enviamos um código de verificação para{" "}
						<span className="font-medium text-foreground">{email}</span>.
					</p>
				</div>

				<FormField
					control={form.control}
					name="otp"
					render={({ field }) => (
						<FormItem className="flex flex-col items-center gap-2">
							<FormLabel>Código de verificação</FormLabel>
							<FormControl>
								<InputOTP
									maxLength={6}
									value={field.value}
									onChange={field.onChange}
									onComplete={form.handleSubmit(onSubmit)}
									disabled={form.formState.isSubmitting}
									containerClassName="justify-center"
								>
									<InputOTPGroup className="*:data-[slot=input-otp-slot]:h-12 *:data-[slot=input-otp-slot]:w-11 *:data-[slot=input-otp-slot]:text-xl">
										<InputOTPSlot index={0} />
										<InputOTPSlot index={1} />
										<InputOTPSlot index={2} />
									</InputOTPGroup>
									<InputOTPSeparator className="mx-2" />
									<InputOTPGroup className="*:data-[slot=input-otp-slot]:h-12 *:data-[slot=input-otp-slot]:w-11 *:data-[slot=input-otp-slot]:text-xl">
										<InputOTPSlot index={3} />
										<InputOTPSlot index={4} />
										<InputOTPSlot index={5} />
									</InputOTPGroup>
								</InputOTP>
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<div className="flex flex-col gap-3">
					<Button
						type="submit"
						className="w-full"
						disabled={form.formState.isSubmitting}
					>
						Confirmar
					</Button>

					<Button
						type="button"
						variant="outline"
						className="w-full gap-2"
						disabled={cooldown > 0}
						onClick={handleResend}
					>
						<RefreshCwIcon className="size-4" />
						{cooldown > 0
							? `Reenviar código (${cooldown}s)`
							: "Reenviar código"}
					</Button>
				</div>
			</form>
		</Form>
	);
}
