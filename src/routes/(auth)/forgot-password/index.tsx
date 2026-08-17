import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { authClient } from "#/core/auth/client";
import {
	type ForgotPasswordInput,
	forgotPasswordSchema,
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
import { Input } from "#/shared/components/ui/input";

export const Route = createFileRoute("/(auth)/forgot-password/")({
	head: () => ({
		meta: [
			{ title: "Recuperar senha — Abyo" },
			{
				name: "description",
				content: "Redefina sua senha de acesso à plataforma.",
			},
		],
	}),
	component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
	const [sent, setSent] = useState(false);

	const form = useForm<ForgotPasswordInput>({
		resolver: zodResolver(forgotPasswordSchema),
		defaultValues: { email: "" },
	});

	async function onSubmit(values: ForgotPasswordInput) {
		const { error } = await authClient.requestPasswordReset({
			email: values.email,
			redirectTo: "/reset-password",
		});

		if (error) {
			const message =
				error.message ?? "Não foi possível enviar o e-mail de redefinição.";
			console.error(message);
			toast.error(message);
			return;
		}

		toast.success("E-mail de redefinição enviado.");
		setSent(true);
	}

	if (sent) {
		return (
			<div className="space-y-2 text-center">
				<h1 className="text-xl font-semibold">Verifique seu e-mail</h1>
				<p className="text-sm text-muted-foreground">
					Se o e-mail informado estiver cadastrado, enviamos um link para
					redefinir sua senha.
				</p>
				<Link to="/login" className="text-sm hover:underline">
					Voltar para o login
				</Link>
			</div>
		);
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
				<div className="space-y-1 text-center">
					<h1 className="text-xl font-semibold">Esqueci minha senha</h1>
					<p className="text-sm text-muted-foreground">
						Informe seu e-mail para receber o link de redefinição.
					</p>
				</div>

				<FormField
					control={form.control}
					name="email"
					render={({ field }) => (
						<FormItem>
							<FormLabel>E-mail</FormLabel>
							<FormControl>
								<Input type="email" autoComplete="email" {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<Button
					type="submit"
					className="w-full"
					disabled={form.formState.isSubmitting}
				>
					Enviar link de redefinição
				</Button>

				<div className="text-center text-sm text-muted-foreground">
					<Link to="/login" className="hover:underline">
						Voltar para o login
					</Link>
				</div>
			</form>
		</Form>
	);
}
