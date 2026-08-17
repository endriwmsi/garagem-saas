import { announcementTypeConfig } from "#/domain/dashboard/lib/announcement-types";
import {
	AnnouncementItem,
	type AnnouncementItemComponentProps,
} from "../announcement-item";

export function SuccessAnnouncementItem(props: AnnouncementItemComponentProps) {
	return (
		<AnnouncementItem {...props} config={announcementTypeConfig.success} />
	);
}
