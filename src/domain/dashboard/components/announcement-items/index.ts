import type { AnnouncementType } from "#/domain/dashboard/schemas/announcement";
import type { AnnouncementItemComponentProps } from "../announcement-item";
import { AlertAnnouncementItem } from "./alert-announcement-item";
import { ClassAnnouncementItem } from "./class-announcement-item";
import { InfoAnnouncementItem } from "./info-announcement-item";
import { NewServiceAnnouncementItem } from "./new-service-announcement-item";
import { SuccessAnnouncementItem } from "./success-announcement-item";

export const announcementItemComponents: Record<
	AnnouncementType,
	(props: AnnouncementItemComponentProps) => React.JSX.Element
> = {
	alert: AlertAnnouncementItem,
	success: SuccessAnnouncementItem,
	class: ClassAnnouncementItem,
	info: InfoAnnouncementItem,
	new_service: NewServiceAnnouncementItem,
};
