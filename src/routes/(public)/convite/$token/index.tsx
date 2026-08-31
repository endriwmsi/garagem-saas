import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { useAcceptInvitation } from "#/domain/seats/hooks/use-seats";
import { getInvitationByToken } from "#/domain/seats/server/accept-invitation";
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

const acceptFormSchema = z.object({
	name: z.string().min(2, "Informe seu nome."),
	username: z
		.string()
		.min(3, "O usuário precisa ter pelo menos 3 caracteres.")
		.max(30, "O usuário pode ter no máximo 30 caracteres.")
		.regex(
			/^[a-zA-Z0-9_.]+$/,
			"Use apenas letras, números, ponto e underscore.",
		),
	password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
});
type AcceptFormInput = z.infer<typeof acceptFormSchema>;

export const Route = createFileRoute("/(public)/convite/$token/")({
	loader: async ({ params }) => {
		return getInvitationByToken({ data: params.token });
	},
	head: () => ({
		meta: [
			{ title: "Aceitar convite — Garagem SaaS" },
			{
				name: "description",
				content: "Aceite o convite para fazer parte da equipe.",
			},
		],
	}),
	component: ConvitePage,
});

function ConvitePage() {
	const { token } = Route.useParams();
	const invitation = Route.useLoaderData();
	const navigate = useNavigate();
	const acceptInvitation = useAcceptInvitation();
	const [serverError, setServerError] = useState<string | null>(null);

	const form = useForm<AcceptFormInput>({
		resolver: zodResolver(acceptFormSchema),
		defaultValues: { name: "", username: "", password: "" },
	});

	if (!invitation) {
		return (
			<div className="flex min-h-screen items-center justify-center p-8">
				<div className="max-w-md space-y-2 text-center">
					<h1 className="text-2xl font-semibold">Convite inválido</h1>
					<p className="text-muted-foreground">
						Este convite não existe, já foi aceito ou expirou. Fale com quem te
						convidou para receber um novo link.
					</p>
				</div>
			</div>
		);
	}

	async function onSubmit(values: AcceptFormInput) {
		setServerError(null);
		try {
			await acceptInvitation.mutateAsync({ token, ...values });
			toast.success("Convite aceito. Faça login para continuar.");
			await navigate({ to: "/login" });
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Falha ao aceitar o convite.";
			setServerError(message);
			toast.error(message);
		}
	}

	return (
		<div className="flex min-h-screen items-center justify-center p-4">
			<div className="w-full max-w-sm space-y-6">
				<div className="space-y-1 text-center">
					<h1 className="text-2xl font-semibold">Você foi convidado</h1>
					<p className="text-sm text-muted-foreground">
						Complete seu cadastro para <strong>{invitation.email}</strong>.
					</p>
				</div>

				<Form {...form}>
					<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
						<FormField
							control={form.control}
							name="name"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Nome</FormLabel>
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
										<Input
											autoComplete="username"
											placeholder="ex: joao.mecanico"
											{...field}
										/>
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
							Criar conta
						</Button>
					</form>
				</Form>
			</div>
		</div>
	);
}
