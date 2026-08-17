import { createFileRoute } from "@tanstack/react-router";
import { useFeedbackList } from "#/domain/feedback/hooks/use-feedback";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Badge } from "#/shared/components/ui/badge";
import { Card, CardContent } from "#/shared/components/ui/card";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/shared/components/ui/table";

export const Route = createFileRoute("/(dashboard)/(admin)/feedback-admin/")({
	head: () => ({
		meta: [
			{ title: "Feedback — Abyo" },
			{
				name: "description",
				content: "Sugestões, problemas e elogios enviados por usuários.",
			},
		],
	}),
	component: FeedbackAdminPage,
});

const TYPE_LABELS: Record<string, string> = {
	SUGGESTION: "Sugestão",
	BUG: "Problema/bug",
	PRAISE: "Elogio",
	OTHER: "Outro",
};

function FeedbackAdminPage() {
	const feedbackQuery = useFeedbackList();

	return (
		<PageContainer>
			<PageHeader
				title="Feedback"
				description="Sugestões, problemas e elogios enviados por usuários."
			/>

			<Card>
				<CardContent>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>De</TableHead>
								<TableHead>Tipo</TableHead>
								<TableHead>Mensagem</TableHead>
								<TableHead>Data</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{feedbackQuery.data?.map((item) => (
								<TableRow key={item.id}>
									<TableCell>{item.userName ?? "Anônimo"}</TableCell>
									<TableCell>
										<Badge variant="outline">{TYPE_LABELS[item.type]}</Badge>
									</TableCell>
									<TableCell className="max-w-md">{item.content}</TableCell>
									<TableCell>
										{item.createdAt.toLocaleDateString("pt-BR")}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>

					{feedbackQuery.data?.length === 0 && (
						<p className="py-6 text-center text-sm text-muted-foreground">
							Nenhum feedback recebido ainda.
						</p>
					)}
				</CardContent>
			</Card>
		</PageContainer>
	);
}
