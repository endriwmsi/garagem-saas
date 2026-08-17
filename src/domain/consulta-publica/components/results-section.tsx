import type { ConsultaResultItem } from "#/domain/consulta-publica/types/consulta";
import { GreetingBanner } from "./greeting-banner";
import { ResultCard } from "./result-card";

export function ResultsSection({
	data,
	documento,
	searchedAt,
	revealed,
	onToggleRevealed,
}: {
	data: ConsultaResultItem[];
	documento: string;
	searchedAt: Date;
	revealed: boolean;
	onToggleRevealed: () => void;
}) {
	return (
		<div className="w-full animate-in space-y-5 fade-in slide-in-from-bottom-4 duration-500">
			<GreetingBanner
				nome={data[0].nome}
				documento={documento}
				total={data.length}
				searchedAt={searchedAt}
				revealed={revealed}
				onToggleRevealed={onToggleRevealed}
			/>

			<div className="space-y-4 pt-2">
				{data.map((item, index) => (
					<div
						key={item.customerId}
						className="animate-in fade-in slide-in-from-bottom-2 duration-500"
						style={{ animationDelay: `${index * 100}ms` }}
					>
						<ResultCard item={item} />
					</div>
				))}
			</div>
		</div>
	);
}
