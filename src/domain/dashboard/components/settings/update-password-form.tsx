import { zodResolver } from "@hookform/resolvers/zod";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { authClient } from "#/core/auth/client";
import {
	type UpdatePasswordInput,
	updatePasswordSchema,
} from "#/domain/settings/schemas/settings";
import { Button } from "#/shared/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "#/shared/components/ui/form";
import { PasswordInput } from "#/shared/components/ui/password-input";

export function UpdatePasswordForm() {
	const [isPending, startTransition] = useTransition();

	const form = useForm<UpdatePasswordInput>({
		resolver: zodResolver(updatePasswordSchema),
		defaultValues: {
			currentPassword: "",
			newPassword: "",
			confirmPassword: "",
		},
	});

	function onSubmit(data: UpdatePasswordInput) {
		startTransition(async () => {
			const result = await authClient.changePassword({
				currentPassword: data.currentPassword,
				newPassword: data.newPassword,
				revokeOtherSessions: false,
			});
			if (result.error) {
				toast.error(result.error.message ?? "Erro ao alterar senha.");
			} else {
				toast.success("Senha alterada com sucesso!");
				form.reset();
			}
		});
	}

	return (
		<Card>
			<CardHeader>
				<CardTitle>Alterar senha</CardTitle>
				<CardDescription>
					Atualize sua senha para manter sua conta segura
				</CardDescription>
			</CardHeader>
			<CardContent>
				<Form {...form}>
					<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
						<FormField
							control={form.control}
							name="currentPassword"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Senha atual</FormLabel>
									<FormControl>
										<PasswordInput
											placeholder="••••••••"
											{...field}
											disabled={isPending}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
						<FormField
							control={form.control}
							name="newPassword"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Nova senha</FormLabel>
									<FormControl>
										<PasswordInput
											placeholder="••••••••"
											{...field}
											disabled={isPending}
										/>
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
									<FormLabel>Confirmar nova senha</FormLabel>
									<FormControl>
										<PasswordInput
											placeholder="••••••••"
											{...field}
											disabled={isPending}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
						<Button type="submit" disabled={isPending}>
							{isPending ? "Salvando..." : "Alterar senha"}
						</Button>
					</form>
				</Form>
			</CardContent>
		</Card>
	);
}
