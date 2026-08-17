export type MemberActions = {
	onApprove: (userId: string) => void;
	onReject: (userId: string) => void;
	onBan: (userId: string) => void;
	onUnban: (userId: string) => void;
	onDelete: (userId: string) => void;
};
