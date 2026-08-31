import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { isBanned } from "#/core/auth/ban";
import { authClient } from "#/core/auth/client";
import { type LoginInput, loginSchema } from "#/domain/auth/schemas/auth";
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
import { PasswordInput } from "#/shared/components/ui/password-input";

export const Route = createFileRoute("/(auth)/login/")({
	head: () => ({
		meta: [
			{ title: "Entrar — Garagem SaaS" },
			{
				name: "description",
				content: "Entre na sua conta para acessar a plataforma.",
			},
		],
	}),
	component: LoginPage,
});

// Heurística simples: se tem "@", trata como e-mail; senão, username. Não
// precisa ser perfeita — só decide qual endpoint do Better Auth chamar.
function isEmailLike(identifier: string): boolean {
	return identifier.includes("@");
}

function LoginPage() {
	const navigate = useNavigate();

	const form = useForm<LoginInput>({
		resolver: zodResolver(loginSchema),
		defaultValues: { identifier: "", password: "" },
	});

	async function onSubmit(values: LoginInput) {
		const identifier = values.identifier.trim();
		const asEmail = isEmailLike(identifier);

		const { data, error } = asEmail
			? await authClient.signIn.email({
					email: identifier,
					password: values.password,
				})
			: await authClient.signIn.username({
					username: identifier,
					password: values.password,
				});

		if (error) {
			if (error.code === "EMAIL_NOT_VERIFIED") {
				toast.error("Confirme seu e-mail antes de entrar.");
				if (asEmail) {
					await navigate({
						to: "/verify-email",
						search: { name: "", email: identifier },
					});
				} else {
					toast.message("Verifique seu e-mail para o código de confirmação.");
				}
				return;
			}

			const message =
				error.message ?? "Não foi possível entrar. Verifique suas credenciais.";
			console.error(message);
			toast.error(message);
			return;
		}

		if (data.user && isBanned(data.user)) {
			await authClient.signOut();
			toast.error(
				data.user.banReason
					? `Sua conta foi banida: ${data.user.banReason}`
					: "Sua conta foi banida. Entre em contato com o suporte.",
			);
			return;
		}

		toast.success("Login realizado com sucesso.");
		await navigate({ to: "/dashboard" });
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
				<div className="space-y-3">
					<div className="flex flex-col mb-10">
						<h1 className="text-xl font-semibold">Acessar sua conta</h1>
						<p className="text-sm text-muted-foreground">
							Acesse sua conta para continuar.
						</p>
					</div>

					<FormField
						control={form.control}
						name="identifier"
						render={({ field }) => (
							<FormItem>
								<FormLabel>E-mail ou usuário</FormLabel>
								<FormControl>
									<Input autoComplete="username" {...field} />
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="password"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Senha</FormLabel>
								<FormControl>
									<PasswordInput autoComplete="current-password" {...field} />
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<div className="flex justify-end text-sm text-muted-foreground">
						<Link to="/forgot-password" className="hover:underline">
							Esqueci minha senha
						</Link>
					</div>

					<Button
						type="submit"
						className="w-full"
						disabled={form.formState.isSubmitting}
					>
						Entrar
					</Button>
				</div>
			</form>
		</Form>
	);
}
