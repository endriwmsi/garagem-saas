import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { RemuneracaoDialog } from "#/domain/equipe/components/remuneracao-dialog";
import { useRoles } from "#/domain/roles/hooks/use-roles";
import {
	useBanSeat,
	useInviteSeat,
	useRevokeInvitation,
	useSeats,
} from "#/domain/seats/hooks/use-seats";
import {
	type InviteSeatInput,
	inviteSeatSchema,
} from "#/domain/seats/schemas/seat";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import { formatCentsToBRL } from "#/shared/components/ui/currency-input";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "#/shared/components/ui/form";
import { Input } from "#/shared/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/shared/components/ui/select";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/shared/components/ui/table";

export const Route = createFileRoute("/(dashboard)/gerenciar-equipe/")({
	head: () => ({
		meta: [
			{ title: "Equipe — Garagem SaaS" },
			{
				name: "description",
				content: "Convide e gerencie os seats da instalação.",
			},
		],
	}),
	component: EquipePage,
});

function EquipePage() {
	const seatsQuery = useSeats();
	const rolesQuery = useRoles();
	const inviteSeat = useInviteSeat();
	const revokeInvitation = useRevokeInvitation();
	const banSeat = useBanSeat();

	const form = useForm<InviteSeatInput>({
		resolver: zodResolver(inviteSeatSchema),
		defaultValues: { email: "", roleId: "" },
	});

	async function onSubmit(values: InviteSeatInput) {
		try {
			await inviteSeat.mutateAsync(values);
			toast.success("Convite enviado.");
			form.reset();
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao convidar.",
			);
		}
	}

	return (
		<PageContainer>
			<PageHeader
				title="Equipe"
				description="Convide e gerencie os seats da instalação."
			/>

			<Card>
				<CardContent>
					<Form {...form}>
						<form
							onSubmit={form.handleSubmit(onSubmit)}
							className="flex items-end gap-3"
						>
							<FormField
								control={form.control}
								name="email"
								render={({ field }) => (
									<FormItem className="flex-1">
										<FormLabel>E-mail</FormLabel>
										<FormControl>
											<Input
												type="email"
												placeholder="nome@empresa.com"
												{...field}
											/>
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
							<FormField
								control={form.control}
								name="roleId"
								render={({ field }) => (
									<FormItem className="w-48">
										<FormLabel>Role</FormLabel>
										<Select onValueChange={field.onChange} value={field.value}>
											<FormControl>
												<SelectTrigger className="w-full">
													<SelectValue placeholder="Selecione" />
												</SelectTrigger>
											</FormControl>
											<SelectContent>
												{rolesQuery.data?.map((role) => (
													<SelectItem key={role.id} value={role.id}>
														{role.name}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
										<FormMessage />
									</FormItem>
								)}
							/>
							<Button type="submit" disabled={form.formState.isSubmitting}>
								Convidar
							</Button>
						</form>
					</Form>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Seats</CardTitle>
				</CardHeader>
				<CardContent>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Nome</TableHead>
								<TableHead>E-mail</TableHead>
								<TableHead>Role</TableHead>
								<TableHead>Remuneração</TableHead>
								<TableHead>Serviços</TableHead>
								<TableHead>Status</TableHead>
								<TableHead />
							</TableRow>
						</TableHeader>
						<TableBody>
							{seatsQuery.data?.seats.map((seat) => (
								<TableRow key={seat.id}>
									<TableCell>{seat.name}</TableCell>
									<TableCell>{seat.email}</TableCell>
									<TableCell>{seat.roleName ?? "—"}</TableCell>
									<TableCell className="text-sm text-muted-foreground">
										{seat.salarioFixoCentavos
											? `${formatCentsToBRL(seat.salarioFixoCentavos)}/mês`
											: seat.valorHoraCentavos
												? `${formatCentsToBRL(seat.valorHoraCentavos)}/h`
												: "—"}
									</TableCell>
									{/* Agregado sobre ordem_servico.mecanicoResponsavelId a
									partir da Fase 7 — até lá, sempre 0. */}
									<TableCell className="text-muted-foreground">0</TableCell>
									<TableCell>
										{seat.isOwner ? (
											<Badge>Owner</Badge>
										) : seat.banned ? (
											<Badge variant="destructive">Desativado</Badge>
										) : (
											<Badge variant="secondary">Ativo</Badge>
										)}
									</TableCell>
									<TableCell className="flex justify-end gap-1 text-right">
										<RemuneracaoDialog
											userId={seat.id}
											userName={seat.name}
											salarioFixoCentavos={seat.salarioFixoCentavos}
											valorHoraCentavos={seat.valorHoraCentavos}
										/>
										{!seat.isOwner && !seat.banned && (
											<Button
												variant="ghost"
												size="sm"
												onClick={async () => {
													try {
														await banSeat.mutateAsync(seat.id);
														toast.success("Seat desativado.");
													} catch (error) {
														toast.error(
															error instanceof Error
																? error.message
																: "Falha ao desativar.",
														);
													}
												}}
											>
												Desativar
											</Button>
										)}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</CardContent>
			</Card>

			{Boolean(seatsQuery.data?.pendingInvitations.length) && (
				<Card>
					<CardHeader>
						<CardTitle>Convites pendentes</CardTitle>
					</CardHeader>
					<CardContent>
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>E-mail</TableHead>
									<TableHead>Role</TableHead>
									<TableHead>Expira em</TableHead>
									<TableHead />
								</TableRow>
							</TableHeader>
							<TableBody>
								{seatsQuery.data?.pendingInvitations.map((invitation) => (
									<TableRow key={invitation.id}>
										<TableCell>{invitation.email}</TableCell>
										<TableCell>{invitation.roleName}</TableCell>
										<TableCell>
											{invitation.expiresAt.toLocaleDateString("pt-BR")}
										</TableCell>
										<TableCell className="text-right">
											<Button
												variant="ghost"
												size="sm"
												onClick={async () => {
													try {
														await revokeInvitation.mutateAsync(invitation.id);
														toast.success("Convite revogado.");
													} catch (error) {
														toast.error(
															error instanceof Error
																? error.message
																: "Falha ao revogar.",
														);
													}
												}}
											>
												Revogar
											</Button>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</CardContent>
				</Card>
			)}
		</PageContainer>
	);
}
