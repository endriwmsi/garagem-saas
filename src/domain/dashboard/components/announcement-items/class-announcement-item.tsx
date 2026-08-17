import { announcementTypeConfig } from "#/domain/dashboard/lib/announcement-types";
import {
	AnnouncementItem,
	type AnnouncementItemComponentProps,
} from "../announcement-item";

export function ClassAnnouncementItem(props: AnnouncementItemComponentProps) {
	return <AnnouncementItem {...props} config={announcementTypeConfig.class} />;
}
