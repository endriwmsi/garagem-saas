import type { Icon } from "@tabler/icons-react";
import type { PermissionString } from "#/core/auth/permissions";

export type NavItem = {
	title: string;
	url: string;
	icon?: Icon;
	permission?: PermissionString;
	search?: Record<string, string>;
	items?: {
		title: string;
		url: string;
	}[];
};
