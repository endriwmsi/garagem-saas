import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { toFriendlyLicenseError } from "#/core/license/messages";
import { type RegisterInput, registerSchema } from "#/domain/auth/schemas/auth";
import { useRegisterMember } from "#/domain/members/hooks/use-members";
import { Button } from "#/shared/components/ui/button";
import { DocumentInput } from "#/shared/components/ui/document-input";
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
import { PhoneInput } from "#/shared/components/ui/phone-input";

const STEPS = [
	{
		number: 1,
		title: "Conta",
		fields: ["name", "email", "password", "confirmPassword"],
	},
	{
		number: 2,
		title: "Documentos",
		fields: ["cpf", "cnpj", "phone", "referredBy"],
	},
	{
		number: 3,
		title: "Endereço",
		fields: ["street", "number", "complement", "neighborhood", "city", "cep"],
	},
] as const satisfies ReadonlyArray<{
	number: number;
	title: string;
	fields: ReadonlyArray<keyof RegisterInput>;
}>;

const DEFAULT_VALUES: RegisterInput = {
	name: "",
	email: "",
	password: "",
	confirmPassword: "",
	phone: "",
	cpf: "",
	cnpj: "",
	street: "",
	number: "",
	complement: "",
	neighborhood: "",
	city: "",
	cep: "",
	referredBy: "",
};

const registerSearchSchema = z.object({
	ref: z.string().optional(),
});

export const Route = createFileRoute("/(auth)/register/")({
	validateSearch: registerSearchSchema,
	head: () => ({
		meta: [
			{ title: "Criar conta — Abyo" },
			{
				name: "description",
				content:
					"Cadastre-se para revender serviços de recuperação de crédito.",
			},
		],
	}),
	component: RegisterPage,
});

function RegisterPage() {
	const navigate = useNavigate();
	const { ref } = Route.useSearch();
	const registerMember = useRegisterMember();
	const [step, setStep] = useState(1);

	const form = useForm<RegisterInput>({
		resolver: zodResolver(registerSchema),
		defaultValues: {
			...DEFAULT_VALUES,
			referredBy: ref ? ref.toUpperCase() : "",
		},
	});

	const currentStep = STEPS[step - 1];

	async function handleNext() {
		const valid = await form.trigger(currentStep.fields);
		if (!valid) return;

		// zodResolver roda o schema inteiro a cada trigger() (o `.refine` de
		// senha exige objeto completo) — isso popula erro em campos de outras
		// etapas ainda não preenchidas. Sem isso, o passo seguinte já nasce com
		// erro exibido antes de qualquer interação do usuário.
		const currentFields: ReadonlyArray<keyof RegisterInput> =
			currentStep.fields;
		const otherFields = STEPS.flatMap((s) => s.fields).filter(
			(field) => !currentFields.includes(field),
		);
		form.clearErrors(otherFields);
		setStep((s) => s + 1);
	}

	function handleBack() {
		setStep((s) => s - 1);
	}

	async function onSubmit(values: RegisterInput) {
		try {
			await registerMember.mutateAsync({
				name: values.name,
				email: values.email,
				password: values.password,
				phone: values.phone,
				cpf: values.cpf,
				cnpj: values.cnpj,
				street: values.street,
				number: values.number,
				complement: values.complement || undefined,
				neighborhood: values.neighborhood,
				city: values.city,
				cep: values.cep,
				referredBy: values.referredBy || undefined,
			});
		} catch (error) {
			const message =
				error instanceof Error
					? toFriendlyLicenseError(error.message)
					: "Não foi possível criar sua conta.";
			console.error(message);
			toast.error(message);
			return;
		}

		await navigate({
			to: "/verify-email",
			search: { name: values.name, email: values.email },
		});
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
				<div className="space-y-3">
					<div className="flex flex-col mb-10">
						<h1 className="text-xl font-semibold">Crie sua conta</h1>
						<p className="text-sm text-muted-foreground">
							Cadastre-se para operar como parceiro da plataforma.
						</p>
					</div>

					<div className="flex items-center justify-center gap-2">
						{STEPS.map((s) => (
							<div
								key={s.number}
								className={`flex items-center gap-2 text-xs ${
									s.number === step
										? "font-medium text-foreground"
										: "text-muted-foreground"
								}`}
							>
								<span
									className={`flex size-5 items-center justify-center rounded-full border ${
										s.number <= step
											? "border-primary bg-primary text-primary-foreground"
											: "border-muted-foreground/30"
									}`}
								>
									{s.number}
								</span>
								{s.title}
								{s.number < STEPS.length && (
									<span className="mx-1 text-muted-foreground/40">—</span>
								)}
							</div>
						))}
					</div>
				</div>

				{step === 1 && (
					<div className="space-y-4">
						<FormField
							control={form.control}
							name="name"
							render={({ field }) => (
								<FormItem>
									<div className="flex">
										<FormLabel>Nome Completo</FormLabel>
										<span className="text-xs text-muted-foreground">*</span>
									</div>
									<FormControl>
										<Input
											autoComplete="name"
											placeholder="ex: João da Silva"
											{...field}
										/>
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
									<div className="flex">
										<FormLabel>Endereço de email</FormLabel>
										<span className="text-xs text-muted-foreground">*</span>
									</div>
									<FormControl>
										<Input
											type="email"
											autoComplete="email"
											placeholder="ex: joao@exemplo.com"
											{...field}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
						<div className="grid grid-cols-2 gap-4">
							<FormField
								control={form.control}
								name="password"
								render={({ field }) => (
									<FormItem>
										<div className="flex">
											<FormLabel>Senha</FormLabel>
											<span className="text-xs text-muted-foreground">*</span>
										</div>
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
										<div className="flex">
											<FormLabel>Confirme sua senha</FormLabel>
											<span className="text-xs text-muted-foreground">*</span>
										</div>
										<FormControl>
											<PasswordInput autoComplete="new-password" {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
						</div>
						<span className="text-xs text-muted-foreground">
							As senhas precisam coincidir e ter pelo menos 8 caracteres.
						</span>
					</div>
				)}

				{step === 2 && (
					<div className="space-y-4">
						<div className="grid grid-cols-2 gap-4">
							<FormField
								control={form.control}
								name="cpf"
								render={({ field }) => (
									<FormItem>
										<div className="flex">
											<FormLabel>CPF</FormLabel>
											<span className="text-xs text-muted-foreground">*</span>
										</div>
										<FormControl>
											<DocumentInput documentType="cpf" {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
							<FormField
								control={form.control}
								name="cnpj"
								render={({ field }) => (
									<FormItem>
										<div className="flex">
											<FormLabel>CNPJ</FormLabel>
											<span className="text-xs text-muted-foreground">*</span>
										</div>
										<FormControl>
											<DocumentInput documentType="cnpj" {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
						</div>
						<FormField
							control={form.control}
							name="phone"
							render={({ field }) => (
								<FormItem>
									<div className="flex">
										<FormLabel>Telefone</FormLabel>
										<span className="text-xs text-muted-foreground">*</span>
									</div>
									<FormControl>
										<PhoneInput autoComplete="tel" {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
						<FormField
							control={form.control}
							name="referredBy"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Código de indicação (opcional)</FormLabel>
									<FormControl>
										<Input
											placeholder="Ex.: ABC123"
											readOnly={Boolean(ref)}
											{...field}
											onChange={(event) =>
												field.onChange(event.target.value.toUpperCase())
											}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
					</div>
				)}

				{step === 3 && (
					<div className="space-y-4">
						<div className="grid grid-cols-3 gap-4">
							<FormField
								control={form.control}
								name="street"
								render={({ field }) => (
									<FormItem className="col-span-2">
										<div className="flex">
											<FormLabel>Logradouro</FormLabel>
											<span className="text-xs text-muted-foreground">*</span>
										</div>
										<FormControl>
											<Input autoComplete="address-line1" {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
							<FormField
								control={form.control}
								name="number"
								render={({ field }) => (
									<FormItem>
										<div className="flex">
											<FormLabel>Número</FormLabel>
											<span className="text-xs text-muted-foreground">*</span>
										</div>
										<FormControl>
											<Input {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
						</div>
						<div className="grid grid-cols-2 gap-4">
							<FormField
								control={form.control}
								name="complement"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Complemento (opcional)</FormLabel>
										<FormControl>
											<Input {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
							<FormField
								control={form.control}
								name="neighborhood"
								render={({ field }) => (
									<FormItem>
										<div className="flex">
											<FormLabel>Bairro</FormLabel>
											<span className="text-xs text-muted-foreground">*</span>
										</div>
										<FormControl>
											<Input {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
						</div>
						<div className="grid grid-cols-2 gap-4">
							<FormField
								control={form.control}
								name="city"
								render={({ field }) => (
									<FormItem>
										<div className="flex">
											<FormLabel>Cidade</FormLabel>
											<span className="text-xs text-muted-foreground">*</span>
										</div>
										<FormControl>
											<Input autoComplete="address-level2" {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
							<FormField
								control={form.control}
								name="cep"
								render={({ field }) => (
									<FormItem>
										<div className="flex">
											<FormLabel>CEP</FormLabel>
											<span className="text-xs text-muted-foreground">*</span>
										</div>
										<FormControl>
											<Input
												placeholder="apenas números"
												autoComplete="postal-code"
												{...field}
											/>
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
						</div>
					</div>
				)}

				<div className="flex gap-3">
					{step > 1 && (
						<Button
							type="button"
							variant="outline"
							className="flex-1"
							onClick={handleBack}
						>
							Voltar
						</Button>
					)}
					{step < STEPS.length ? (
						<Button type="button" className="flex-1" onClick={handleNext}>
							Próximo
						</Button>
					) : (
						<Button
							type="submit"
							className="flex-1"
							disabled={form.formState.isSubmitting}
						>
							Criar conta
						</Button>
					)}
				</div>

				<div className="text-center text-sm text-muted-foreground">
					Já tem conta?{" "}
					<Link to="/login" className="underline text-primary">
						Entrar
					</Link>
				</div>

				<div className="text-center text-xs text-muted-foreground">
					Criando sua conta, você concorda com os nossos{" "}
					<Link to="/termos-e-condicoes" className="underline text-primary">
						Termos de Serviço
					</Link>{" "}
					e{" "}
					<Link
						to="/politica-de-privacidade"
						className="underline text-primary"
					>
						Política de Privacidade
					</Link>
					.
				</div>
			</form>
		</Form>
	);
}
