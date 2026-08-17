import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { statements } from "#/core/auth/permissions";
import {
	useCreateRole,
	useDeleteRole,
	useRoles,
	useUpdateRole,
} from "#/domain/roles/hooks/use-roles";
import {
	type CreateRoleInput,
	createRoleSchema,
} from "#/domain/roles/schemas/role";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import { Card, CardContent } from "#/shared/components/ui/card";
import { Checkbox } from "#/shared/components/ui/checkbox";
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "#/shared/components/ui/dialog";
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
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/shared/components/ui/table";

export const Route = createFileRoute("/(dashboard)/(admin)/gerenciar-roles/")({
	head: () => ({
		meta: [
			{ title: "Roles — Abyo" },
			{
				name: "description",
				content: "Permissões por recurso e ação.",
			},
		],
	}),
	component: RolesPage,
});

const RESOURCES = Object.keys(statements) as Array<keyof typeof statements>;

function RolesPage() {
	const rolesQuery = useRoles();
	const deleteRole = useDeleteRole();
	const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
	const [dialogOpen, setDialogOpen] = useState(false);

	const editingRole =
		rolesQuery.data?.find((role) => role.id === editingRoleId) ?? null;

	return (
		<PageContainer>
			<PageHeader
				title="Roles"
				description="Permissões por recurso e ação (seção 5.2)."
				actions={
					<Dialog
						open={dialogOpen}
						onOpenChange={(open) => {
							setDialogOpen(open);
							if (!open) setEditingRoleId(null);
						}}
					>
						<DialogTrigger asChild>
							<Button
								onClick={() => {
									setEditingRoleId(null);
									setDialogOpen(true);
								}}
							>
								Nova role
							</Button>
						</DialogTrigger>
						<DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
							<RoleForm
								role={editingRole}
								onDone={() => {
									setDialogOpen(false);
									setEditingRoleId(null);
								}}
							/>
						</DialogContent>
					</Dialog>
				}
			/>

			<Card>
				<CardContent>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Nome</TableHead>
								<TableHead>Descrição</TableHead>
								<TableHead>Tipo</TableHead>
								<TableHead />
							</TableRow>
						</TableHeader>
						<TableBody>
							{rolesQuery.data?.map((role) => (
								<TableRow key={role.id}>
									<TableCell className="font-medium">{role.name}</TableCell>
									<TableCell className="text-muted-foreground">
										{role.description}
									</TableCell>
									<TableCell>
										{role.isSystem ? (
											<Badge variant="secondary">Padrão</Badge>
										) : (
											<Badge variant="outline">Customizada</Badge>
										)}
									</TableCell>
									<TableCell className="space-x-2 text-right">
										{!role.isSystem && (
											<>
												<Button
													variant="ghost"
													size="sm"
													onClick={() => {
														setEditingRoleId(role.id);
														setDialogOpen(true);
													}}
												>
													Editar
												</Button>
												<Button
													variant="ghost"
													size="sm"
													onClick={async () => {
														try {
															await deleteRole.mutateAsync(role.id);
															toast.success("Role excluída.");
														} catch (error) {
															toast.error(
																error instanceof Error
																	? error.message
																	: "Falha ao excluir.",
															);
														}
													}}
												>
													Excluir
												</Button>
											</>
										)}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</CardContent>
			</Card>
		</PageContainer>
	);
}

function RoleForm({
	role,
	onDone,
}: {
	role: {
		id: string;
		name: string;
		description: string | null;
		permissions: Record<string, string[]>;
	} | null;
	onDone: () => void;
}) {
	const createRole = useCreateRole();
	const updateRole = useUpdateRole();

	const form = useForm<CreateRoleInput>({
		resolver: zodResolver(createRoleSchema),
		defaultValues: {
			name: role?.name ?? "",
			description: role?.description ?? "",
			permissions: role?.permissions ?? {},
		},
	});

	async function onSubmit(values: CreateRoleInput) {
		try {
			if (role) {
				await updateRole.mutateAsync({ ...values, id: role.id });
			} else {
				await createRole.mutateAsync(values);
			}
			toast.success("Role salva.");
			onDone();
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao salvar a role.",
			);
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
				<DialogHeader>
					<DialogTitle>{role ? "Editar role" : "Nova role"}</DialogTitle>
				</DialogHeader>

				<FormField
					control={form.control}
					name="name"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Nome</FormLabel>
							<FormControl>
								<Input {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={form.control}
					name="description"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Descrição</FormLabel>
							<FormControl>
								<Input {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={form.control}
					name="permissions"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Permissões</FormLabel>
							<div className="grid gap-3 rounded-md border p-3">
								{RESOURCES.map((resource) => (
									<div
										key={resource}
										className="grid grid-cols-[8rem_1fr] items-start gap-2"
									>
										<span className="pt-1 text-sm font-medium">{resource}</span>
										<div className="flex flex-wrap gap-3">
											{statements[resource].map((action) => {
												const checked =
													field.value[resource]?.includes(action) ?? false;
												const checkboxId = `permission-${resource}-${action}`;
												return (
													<div
														key={action}
														className="flex items-center gap-1.5 text-sm"
													>
														<Checkbox
															id={checkboxId}
															checked={checked}
															onCheckedChange={(value) => {
																const current = field.value[resource] ?? [];
																const next = value
																	? [...current, action]
																	: current.filter((a) => a !== action);
																field.onChange({
																	...field.value,
																	[resource]: next,
																});
															}}
														/>
														<label htmlFor={checkboxId}>{action}</label>
													</div>
												);
											})}
										</div>
									</div>
								))}
							</div>
							<FormMessage />
						</FormItem>
					)}
				/>

				<DialogFooter>
					<Button type="submit" disabled={form.formState.isSubmitting}>
						Salvar
					</Button>
				</DialogFooter>
			</form>
		</Form>
	);
}
