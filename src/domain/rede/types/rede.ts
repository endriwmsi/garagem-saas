export interface NetworkNode {
	id: string;
	name: string;
	email: string;
	referralCode: string;
	referredBy: string | null;
	accountType: "seat" | "member";
	approved: boolean;
	banned: boolean;
	createdAt: Date;
}

export interface NetworkTreeNode extends NetworkNode {
	children: NetworkTreeNode[];
}

export interface NetworkReferral extends NetworkNode {
	level: number;
}
