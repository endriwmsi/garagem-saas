import { announcementTypeConfig } from "#/domain/dashboard/lib/announcement-types";
import {
	AnnouncementItem,
	type AnnouncementItemComponentProps,
} from "../announcement-item";

export function AlertAnnouncementItem(props: AnnouncementItemComponentProps) {
	return <AnnouncementItem {...props} config={announcementTypeConfig.alert} />;
}
