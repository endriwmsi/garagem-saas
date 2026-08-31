import { IconArrowRight } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { announcementTypeConfig } from "#/domain/dashboard/lib/announcement-types";
import {
	AnnouncementItem,
	type AnnouncementItemComponentProps,
} from "../announcement-item";

export function NewServiceAnnouncementItem(
	props: AnnouncementItemComponentProps,
) {
	return (
		<AnnouncementItem {...props} config={announcementTypeConfig.new_service}>
			<Link
				to="/gerenciar-servicos"
				className="inline-flex items-center gap-1 text-xs font-medium text-purple-500 hover:underline"
			>
				Ver serviços
				<IconArrowRight className="h-3 w-3" />
			</Link>
		</AnnouncementItem>
	);
}
