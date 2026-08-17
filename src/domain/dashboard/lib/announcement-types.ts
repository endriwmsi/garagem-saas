import {
	IconAlertTriangle,
	IconCircleCheck,
	IconInfoCircle,
	IconSchool,
	IconSparkles,
} from "@tabler/icons-react";
import type { AnnouncementType } from "../schemas/announcement";

export const announcementTypeConfig: Record<
	AnnouncementType,
	{
		label: string;
		icon: typeof IconAlertTriangle;
		badgeClassName: string;
		iconClassName: string;
		iconWrapClassName: string;
	}
> = {
	alert: {
		label: "Alerta",
		icon: IconAlertTriangle,
		badgeClassName: "bg-red-500 text-white",
		iconClassName: "text-red-500",
		iconWrapClassName: "bg-red-500/10",
	},
	success: {
		label: "Sucesso",
		icon: IconCircleCheck,
		badgeClassName: "bg-green-500 text-white",
		iconClassName: "text-green-500",
		iconWrapClassName: "bg-green-500/10",
	},
	class: {
		label: "Aula",
		icon: IconSchool,
		badgeClassName: "bg-orange-500 text-white",
		iconClassName: "text-orange-500",
		iconWrapClassName: "bg-orange-500/10",
	},
	info: {
		label: "Informação",
		icon: IconInfoCircle,
		badgeClassName: "bg-blue-500 text-white",
		iconClassName: "text-blue-500",
		iconWrapClassName: "bg-blue-500/10",
	},
	new_service: {
		label: "Novo serviço",
		icon: IconSparkles,
		badgeClassName: "bg-purple-500 text-white",
		iconClassName: "text-purple-500",
		iconWrapClassName: "bg-purple-500/10",
	},
};
