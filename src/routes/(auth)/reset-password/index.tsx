import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { authClient } from "#/core/auth/client";
import {
	type ResetPasswordInput,
	resetPasswordSchema,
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
import { PasswordInput } from "#/shared/components/ui/password-input";

const resetPasswordSearchSchema = z.object({
	token: z.string().optional(),
	error: z.string().optional(),
});

export const Route = createFileRoute("/(auth)/reset-password/")({
	validateSearch: resetPasswordSearchSchema,
	head: () => ({
		meta: [
			{ title: "Redefinir senha — Abyo" },
			{
				name: "description",
				content: "Defina uma nova senha de acesso à plataforma.",
			},
		],
	}),
	component: ResetPasswordPage,
});

function ResetPasswordPage() {
	const { token, error } = Route.useSearch();
	const navigate = useNavigate();

	const form = useForm<ResetPasswordInput>({
		resolver: zodResolver(resetPasswordSchema),
		defaultValues: { newPassword: "", confirmPassword: "" },
	});

	if (!token || error) {
		return (
			<div className="space-y-2 text-center">
				<h1 className="text-xl font-semibold">Link inválido ou expirado</h1>
				<p className="text-sm text-muted-foreground">
					Solicite um novo link de redefinição de senha.
				</p>
				<Link
					to="/forgot-password"
					className="text-sm hover:underline block mt-4"
				>
					Solicitar novo link
				</Link>
			</div>
		);
	}

	async function onSubmit(values: ResetPasswordInput) {
		const { error } = await authClient.resetPassword({
			newPassword: values.newPassword,
			token,
		});

		if (error) {
			const message = error.message ?? "Não foi possível redefinir sua senha.";
			console.error(message);
			toast.error(message);
			return;
		}

		toast.success("Senha redefinida com sucesso.");
		await navigate({ to: "/login" });
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
				<div className="space-y-1 text-center">
					<h1 className="text-xl font-semibold">Redefinir senha</h1>
					<p className="text-sm text-muted-foreground">
						Escolha uma nova senha para acessar sua conta.
					</p>
				</div>

				<FormField
					control={form.control}
					name="newPassword"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Nova senha</FormLabel>
							<FormControl>
								<PasswordInput autoComplete="new-password" {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={form.control}
					name="confirmPassword"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Confirme a nova senha</FormLabel>
							<FormControl>
								<PasswordInput autoComplete="new-password" {...field} />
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
					Redefinir senha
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
