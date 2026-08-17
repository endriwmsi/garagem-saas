import { IconPlus, IconTrash } from "@tabler/icons-react";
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
import { Badge } from "#/shared/components/ui/badge";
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
import { useAdBanners, useDeleteAdBanner } from "../hooks/use-ad-banners";
import { AdBannerForm } from "./ad-banner-form";

export type AdBannerRow = NonNullable<
	ReturnType<typeof useAdBanners>["data"]
>[number];

export function AdBannersCard({ className }: { className?: string }) {
	const [creating, setCreating] = useState(false);
	const [editingBanner, setEditingBanner] = useState<AdBannerRow | null>(null);
	const [deletingId, setDeletingId] = useState<string | null>(null);

	const bannersQuery = useAdBanners();
	const deleteAdBanner = useDeleteAdBanner();

	async function handleDelete() {
		if (!deletingId) return;
		try {
			await deleteAdBanner.mutateAsync(deletingId);
			toast.success("Banner removido.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao remover banner.",
			);
		} finally {
			setDeletingId(null);
		}
	}

	const banners = bannersQuery.data;

	return (
		<Card className={cn(className)}>
			<CardHeader className="flex flex-row items-center justify-between space-y-0">
				<CardTitle className="text-sm font-medium">
					Banners de anúncio
				</CardTitle>
				<Button
					variant="outline"
					size="icon"
					className="size-7"
					onClick={() => setCreating(true)}
				>
					<IconPlus className="h-4 w-4" />
					<span className="sr-only">Novo banner</span>
				</Button>
			</CardHeader>
			<CardContent>
				{!banners || banners.length === 0 ? (
					<p className="text-sm text-muted-foreground">
						Nenhum banner cadastrado.
					</p>
				) : (
					<ScrollArea className="h-72 scroll-fade-y scroll-fade-4">
						<div className="space-y-2">
							{banners.map((banner) => (
								<div
									key={banner.id}
									className="flex items-stretch justify-between gap-2 rounded-lg border border-border/60 bg-muted/30"
								>
									<button
										type="button"
										onClick={() => setEditingBanner(banner)}
										className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-3 text-left transition-colors hover:bg-muted/60"
									>
										<img
											src={banner.desktopImageUrl}
											alt={banner.alt}
											className="h-10 w-16 shrink-0 rounded object-cover"
										/>
										<div className="min-w-0 space-y-1">
											<div className="flex flex-wrap items-center gap-2">
												<span className="truncate text-sm font-medium">
													{banner.alt}
												</span>
												{!banner.active && (
													<Badge variant="secondary">Inativo</Badge>
												)}
											</div>
										</div>
									</button>
									<div className="flex items-start p-3 pl-0">
										<Button
											variant="ghost"
											size="icon"
											className="size-7 shrink-0 text-muted-foreground hover:text-destructive"
											onClick={() => setDeletingId(banner.id)}
										>
											<IconTrash className="h-4 w-4" />
											<span className="sr-only">Excluir banner</span>
										</Button>
									</div>
								</div>
							))}
						</div>
					</ScrollArea>
				)}
			</CardContent>

			<Dialog open={creating} onOpenChange={setCreating}>
				<DialogContent className="sm:max-w-xl">
					<AdBannerForm onDone={() => setCreating(false)} />
				</DialogContent>
			</Dialog>

			<Dialog
				open={editingBanner !== null}
				onOpenChange={(open) => !open && setEditingBanner(null)}
			>
				<DialogContent className="sm:max-w-xl">
					{editingBanner && (
						<AdBannerForm
							key={editingBanner.id}
							banner={editingBanner}
							onDone={() => setEditingBanner(null)}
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
						<AlertDialogTitle>Excluir banner?</AlertDialogTitle>
						<AlertDialogDescription>
							Esta ação é irreversível. O banner deixará de aparecer no
							carrossel.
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
