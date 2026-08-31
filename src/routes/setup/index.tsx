import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
	type CreateOwnerInput,
	createOwnerSchema,
} from "#/domain/setup/schemas/create-owner";
import {
	checkSetupStatus,
	createOwner,
} from "#/domain/setup/server/create-owner";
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

// Wizard de primeira execução (seção 8) — só acessível com banco vazio.
export const Route = createFileRoute("/setup/")({
	beforeLoad: async () => {
		const { alreadySetUp } = await checkSetupStatus();
		if (alreadySetUp) {
			throw redirect({ to: "/login" });
		}
	},
	head: () => ({
		meta: [
			{ title: "Configuração inicial — Garagem SaaS" },
			{
				name: "description",
				content: "Configure a conta owner na primeira execução da plataforma.",
			},
		],
	}),
	component: SetupPage,
});

function SetupPage() {
	const navigate = useNavigate();
	const [serverError, setServerError] = useState<string | null>(null);

	const form = useForm<CreateOwnerInput>({
		resolver: zodResolver(createOwnerSchema),
		defaultValues: {
			companyName: "",
			name: "",
			username: "",
			email: "",
			password: "",
		},
	});

	async function onSubmit(values: CreateOwnerInput) {
		setServerError(null);
		try {
			await createOwner({ data: values });
			toast.success("Instalação configurada. Faça login para continuar.");
			await navigate({ to: "/login" });
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Falha ao concluir o setup.";
			setServerError(message);
			toast.error(message);
		}
	}

	return (
		<div className="flex min-h-screen items-center justify-center p-4">
			<div className="w-full max-w-md space-y-6">
				<div className="space-y-1 text-center">
					<h1 className="text-2xl font-semibold">Configuração inicial</h1>
					<p className="text-sm text-muted-foreground">
						Esta instalação ainda não foi configurada. Crie a conta do Owner
						para começar.
					</p>
				</div>

				<Form {...form}>
					<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
						<FormField
							control={form.control}
							name="companyName"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Nome da empresa</FormLabel>
									<FormControl>
										<Input {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="name"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Seu nome</FormLabel>
									<FormControl>
										<Input autoComplete="name" {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="username"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Usuário</FormLabel>
									<FormControl>
										<Input autoComplete="username" {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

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

						<FormField
							control={form.control}
							name="password"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Senha</FormLabel>
									<FormControl>
										<Input
											type="password"
											autoComplete="new-password"
											{...field}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						{serverError && (
							<p className="text-sm text-destructive">{serverError}</p>
						)}

						<Button
							type="submit"
							className="w-full"
							disabled={form.formState.isSubmitting}
						>
							Criar Owner e concluir setup
						</Button>
					</form>
				</Form>
			</div>
		</div>
	);
}
