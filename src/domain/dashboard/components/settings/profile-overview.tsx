import { Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useUpdateProfile } from "#/domain/settings/hooks/use-settings";
import { Badge } from "#/shared/components/ui/badge";
import { Card, CardContent } from "#/shared/components/ui/card";
import { Separator } from "#/shared/components/ui/separator";
import {
	Tabs,
	TabsContent,
	TabsList,
	TabsTrigger,
} from "#/shared/components/ui/tabs";
import { AvatarSection } from "./avatar-section";
import { ProfileInfoRows, type ProfileInfoValues } from "./profile-info-rows";
import { UpdatePasswordForm } from "./update-password-form";

interface UserProfile {
	id: string;
	name: string;
	email: string;
	phone?: string | null;
	image?: string | null;
	cpf?: string | null;
	cnpj?: string | null;
	street?: string | null;
	number?: string | null;
	complement?: string | null;
	neighborhood?: string | null;
	city?: string | null;
	uf?: string | null;
	cep?: string | null;
}

type SettingsTab = "perfil" | "assinatura" | "seguranca" | "instalacao";

interface ProfileOverviewProps {
	user: UserProfile;
	isSubscriptionActive: boolean;
	subscriptionContent: React.ReactNode;
	installationContent?: React.ReactNode;
	defaultTab?: SettingsTab;
}

export function ProfileOverview({
	user,
	isSubscriptionActive,
	subscriptionContent,
	installationContent,
	defaultTab = "perfil",
}: ProfileOverviewProps) {
	const [profileValues, setProfileValues] = useState<ProfileInfoValues>({
		name: user.name,
		email: user.email,
		phone: user.phone ?? "",
		cpf: user.cpf ?? "",
		cnpj: user.cnpj ?? "",
		street: user.street ?? "",
		number: user.number ?? "",
		complement: user.complement ?? "",
		neighborhood: user.neighborhood ?? "",
		city: user.city ?? "",
		uf: user.uf ?? "",
		cep: user.cep ?? "",
	});
	const updateProfile = useUpdateProfile();

	async function handleSaveProfile(
		field: keyof ProfileInfoValues,
		value: string,
	) {
		try {
			await updateProfile.mutateAsync({ [field]: value });
			setProfileValues((prev) => ({ ...prev, [field]: value }));
			toast.success("Perfil atualizado com sucesso.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Erro ao atualizar perfil.",
			);
			throw error;
		}
	}

	return (
		<div className="w-full pb-10">
			<div className="h-48 bg-linear-to-r from-primary to-primary/80" />

			<div className="px-6 xl:px-64">
				<div className="px-1">
					<div className="mb-10 flex flex-col lg:flex-row lg:items-start lg:justify-between">
						<div className="flex w-full flex-col items-center gap-6 lg:w-auto lg:flex-row lg:items-start">
							<div className="-mt-15">
								<AvatarSection
									currentImage={user.image ?? null}
									userName={user.name}
								/>
							</div>

							<div className="mt-3 mb-6 text-center lg:mt-6 lg:text-left">
								<div className="flex items-center justify-center gap-2 lg:justify-start">
									<h1 className="text-lg font-bold xl:text-xl">
										{profileValues.name}
									</h1>
									{isSubscriptionActive && (
										<Badge variant="secondary" className="text-xs">
											<Check className="h-4 w-4 text-green-500" />
										</Badge>
									)}
								</div>
								<p className="mt-1 text-xs text-muted-foreground xl:text-sm">
									{profileValues.email}
								</p>
							</div>
						</div>
					</div>

					<Tabs key={defaultTab} defaultValue={defaultTab}>
						<TabsList className="w-full border bg-linear-to-br from-neutral-100 via-neutral-100 to-neutral-200 dark:from-neutral-950 dark:via-neutral-950 dark:to-neutral-800">
							<TabsTrigger value="perfil">Perfil</TabsTrigger>
							<TabsTrigger value="assinatura">Assinatura</TabsTrigger>
							<TabsTrigger value="seguranca">Segurança</TabsTrigger>
							{installationContent && (
								<TabsTrigger value="instalacao">Instalação</TabsTrigger>
							)}
						</TabsList>

						<Separator className="mt-5" />

						<TabsContent value="perfil" className="mt-6 space-y-4">
							<Card className="border bg-linear-to-br from-neutral-100 via-neutral-100 to-neutral-200 dark:from-neutral-950 dark:via-neutral-950 dark:to-neutral-800">
								<CardContent className="flex flex-col gap-3 pt-0">
									<ProfileInfoRows
										values={profileValues}
										onSave={handleSaveProfile}
									/>
								</CardContent>
							</Card>
						</TabsContent>

						<TabsContent value="assinatura" className="mt-6">
							{subscriptionContent}
						</TabsContent>

						<TabsContent value="seguranca" className="mt-6">
							<UpdatePasswordForm />
						</TabsContent>

						{installationContent && (
							<TabsContent value="instalacao" className="mt-6">
								{installationContent}
							</TabsContent>
						)}
					</Tabs>
				</div>
			</div>
		</div>
	);
}
