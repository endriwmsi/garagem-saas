import { IconPlus, IconSpeakerphone } from "@tabler/icons-react";
import { useState } from "react";
import { toast } from "sonner";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "#/shared/components/ui/alert-dialog";
import { Button } from "#/shared/components/ui/button";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import { Dialog, DialogContent } from "#/shared/components/ui/dialog";
import { ScrollArea } from "#/shared/components/ui/scroll-area";
import { cn } from "#/shared/lib/utils";
import {
	useActiveAnnouncements,
	useAnnouncements,
	useDeleteAnnouncement,
} from "../hooks/use-dashboard";
import { AnnouncementForm } from "./announcement-form";
import type { AnnouncementRow } from "./announcement-item";
import { announcementItemComponents } from "./announcement-items";

type AnnouncementCardProps = {
	canManage: boolean;
	className?: string;
};

export function AnnouncementsCard({
	canManage,
	className,
}: AnnouncementCardProps) {
	const [creating, setCreating] = useState(false);
	const [editingAnnouncement, setEditingAnnouncement] =
		useState<AnnouncementRow | null>(null);
	const [deletingId, setDeletingId] = useState<string | null>(null);

	const activeQuery = useActiveAnnouncements({ enabled: !canManage });
	// Seat com permissão de gerenciar vê também os inativos (pra poder reativar/excluir).
	const allQuery = useAnnouncements({ enabled: canManage });
	const deleteAnnouncement = useDeleteAnnouncement();

	const announcements = canManage ? allQuery.data : activeQuery.data;

	async function handleDelete() {
		if (!deletingId) return;
		try {
			await deleteAnnouncement.mutateAsync(deletingId);
			toast.success("Aviso removido.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao remover aviso.",
			);
		} finally {
			setDeletingId(null);
		}
	}

	return (
		<Card className={cn("bg-linear-to-br from-primary/12 to-card", className)}>
			<CardHeader className="flex flex-row items-center justify-between space-y-0">
				<CardTitle className="flex items-center gap-2 text-sm font-medium">
					<IconSpeakerphone className="h-4 w-4 text-chart-3" />
					Avisos
				</CardTitle>
				{canManage && (
					<Button
						variant="outline"
						size="icon"
						className="size-7"
						onClick={() => setCreating(true)}
					>
						<IconPlus className="h-4 w-4" />
						<span className="sr-only">Novo aviso</span>
					</Button>
				)}
			</CardHeader>
			<CardContent>
				{!announcements || announcements.length === 0 ? (
					<p className="text-sm text-muted-foreground">
						Nenhum aviso no momento.
					</p>
				) : (
					<ScrollArea className="h-92 scroll-fade-y scroll-fade-4">
						<div className="space-y-2">
							{announcements.map((announcement) => {
								const AnnouncementItemComponent =
									announcementItemComponents[announcement.type];
								return (
									<AnnouncementItemComponent
										key={announcement.id}
										announcement={announcement}
										canManage={canManage}
										onEdit={() => setEditingAnnouncement(announcement)}
										onDeleteRequest={() => setDeletingId(announcement.id)}
									/>
								);
							})}
						</div>
					</ScrollArea>
				)}
			</CardContent>

			<Dialog open={creating} onOpenChange={setCreating}>
				<DialogContent>
					<AnnouncementForm onDone={() => setCreating(false)} />
				</DialogContent>
			</Dialog>

			<Dialog
				open={editingAnnouncement !== null}
				onOpenChange={(open) => !open && setEditingAnnouncement(null)}
			>
				<DialogContent>
					{editingAnnouncement && (
						<AnnouncementForm
							key={editingAnnouncement.id}
							announcement={editingAnnouncement}
							onDone={() => setEditingAnnouncement(null)}
						/>
					)}
				</DialogContent>
			</Dialog>

			<AlertDialog
				open={deletingId !== null}
				onOpenChange={(open) => !open && setDeletingId(null)}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Excluir aviso?</AlertDialogTitle>
						<AlertDialogDescription>
							Esta ação é irreversível. O aviso deixará de aparecer para todos
							os usuários.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancelar</AlertDialogCancel>
						<AlertDialogAction
							onClick={handleDelete}
							className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
						>
							Excluir
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</Card>
	);
}
