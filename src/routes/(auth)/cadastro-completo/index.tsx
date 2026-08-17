import { IconBrandWhatsapp } from "@tabler/icons-react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { env } from "#/env";
import { Button } from "#/shared/components/ui/button";

const cadastroCompletoSearchSchema = z.object({
	name: z.string().catch(""),
	email: z.string().catch(""),
});

function buildWhatsappUrl(name: string, email: string): string | null {
	const number = env.VITE_ADMIN_WHATSAPP_NUMBER;
	if (!number) return null;

	const text = [
		"Olá! Acabei de me cadastrar na plataforma.",
		name && `Nome: ${name}`,
		email && `E-mail: ${email}`,
		"",
		"Gostaria de solicitar a aprovação do meu cadastro.",
	]
		.filter(Boolean)
		.join("\n");

	return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

// Pós-registro (seção 5.1) — member não fica logado após o cadastro (ver
// comentário em `register-member.ts`), então nome/e-mail vêm por search
// param em vez de sessão. Aprovação em si continua manual pelo admin em
// `/usuarios` — este botão só acelera avisar que existe cadastro pendente.
export const Route = createFileRoute("/(auth)/cadastro-completo/")({
	validateSearch: cadastroCompletoSearchSchema,
	head: () => ({
		meta: [{ title: "Cadastro completo — Abyo" }],
	}),
	component: CadastroCompletoPage,
});

function CadastroCompletoPage() {
	const { name, email } = Route.useSearch();
	const whatsappUrl = buildWhatsappUrl(name, email);

	return (
		<div className="space-y-6 text-center">
			<div className="space-y-2">
				<h1 className="text-xl font-semibold">Cadastro completo!</h1>
				<p className="text-sm text-muted-foreground">
					Sua conta foi criada com sucesso. Agora só falta a aprovação de um
					administrador para você acessar a plataforma.
				</p>
			</div>

			{whatsappUrl && (
				<Button asChild className="w-full gap-2">
					<a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
						<IconBrandWhatsapp className="size-4" />
						Solicitar aprovação no WhatsApp
					</a>
				</Button>
			)}

			<div className="text-center text-sm text-muted-foreground">
				Já foi aprovado?{" "}
				<Link to="/login" className="underline text-primary">
					Entrar
				</Link>
			</div>
		</div>
	);
}
