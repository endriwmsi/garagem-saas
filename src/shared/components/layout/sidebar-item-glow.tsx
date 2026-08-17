import { AnimatePresence, motion } from "framer-motion";

export function SidebarItemGlow({ visible }: { visible: boolean }) {
	return (
		<AnimatePresence>
			{visible && (
				<motion.div
					className="absolute inset-0 pointer-events-none rounded-md overflow-hidden flex items-center"
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					exit={{ opacity: 0 }}
					transition={{ duration: 0.25, ease: "easeInOut" }}
				>
					<div className="absolute right-0 top-0 bottom-0 w-28 bg-linear-to-l from-primary/40 via-primary/12 to-transparent" />
					<div className="absolute -right-3 top-0 bottom-0 w-10 bg-primary/25 blur-md" />
					<div
						className="absolute -right-0.5 rounded-lg w-1 h-5 bg-linear-to-b from-primary/90 via-white/90 dark:via-slate-950/90 to-primary/90"
						style={{
							boxShadow:
								"0 0 4px 1px var(--primary), 0 0 12px 3px color-mix(in oklch, var(--primary) 70%, transparent), 0 0 28px 7px color-mix(in oklch, var(--primary) 40%, transparent)",
						}}
					/>
				</motion.div>
			)}
		</AnimatePresence>
	);
}
