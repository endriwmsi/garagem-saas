import { motion } from "framer-motion";
import { Skeleton } from "#/shared/components/ui/skeleton";
import { Table, TableHead, TableHeader } from "#/shared/components/ui/table";

interface DataTableSkeletonProps {
	columnCount: number;
	rowCount?: number;
}

const rowVariants = {
	hidden: { opacity: 0, y: 8 },
	show: { opacity: 1, y: 0 },
};

// Linhas em `tr`/`td` puros (não `TableRow`/`TableCell`) porque essas
// exportações não fazem forwardRef — `motion()` precisa do ref pra animar.
export function DataTableSkeleton({
	columnCount,
	rowCount = 8,
}: DataTableSkeletonProps) {
	return (
		<div className="rounded-md border">
			<Table>
				<TableHeader>
					<tr className="border-b">
						{Array.from({ length: columnCount }).map((_, index) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: colunas estáticas do skeleton, sem identidade própria
							<TableHead key={`skeleton-head-${index}`}>
								<Skeleton className="h-4 w-20" />
							</TableHead>
						))}
					</tr>
				</TableHeader>
				<tbody className="[&_tr:last-child]:border-0">
					{Array.from({ length: rowCount }).map((_, rowIndex) => (
						<motion.tr
							// biome-ignore lint/suspicious/noArrayIndexKey: linhas estáticas do skeleton, sem identidade própria
							key={`skeleton-row-${rowIndex}`}
							initial="hidden"
							animate="show"
							variants={rowVariants}
							transition={{
								duration: 0.25,
								ease: "easeOut",
								delay: rowIndex * 0.04,
							}}
							className="border-b odd:bg-muted/20"
						>
							{Array.from({ length: columnCount }).map((_, colIndex) => (
								<td
									// biome-ignore lint/suspicious/noArrayIndexKey: células estáticas do skeleton, sem identidade própria
									key={`skeleton-cell-${rowIndex}-${colIndex}`}
									className="p-2"
								>
									<Skeleton className="h-4 w-full max-w-32" />
								</td>
							))}
						</motion.tr>
					))}
				</tbody>
			</Table>
		</div>
	);
}
