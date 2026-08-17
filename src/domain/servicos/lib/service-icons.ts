import {
	type Icon,
	IconBriefcase,
	IconBuildingBank,
	IconCertificate,
	IconClipboardCheck,
	IconCoin,
	IconCreditCard,
	IconFileCheck,
	IconFileText,
	IconGavel,
	IconHeadset,
	IconId,
	IconMailbox,
	IconPhoneCall,
	IconReceipt,
	IconScale,
	IconSearch,
	IconShieldCheck,
	IconUserCheck,
	IconUsers,
	IconWallet,
} from "@tabler/icons-react";

// Conjunto curado (não todos os ~5k ícones do tabler) — mantém o picker do
// admin e o fallback do dashboard em um universo pequeno e previsível.
export const SERVICE_ICONS: Record<string, Icon> = {
	"file-text": IconFileText,
	"file-check": IconFileCheck,
	search: IconSearch,
	receipt: IconReceipt,
	"credit-card": IconCreditCard,
	wallet: IconWallet,
	coin: IconCoin,
	scale: IconScale,
	gavel: IconGavel,
	"shield-check": IconShieldCheck,
	"clipboard-check": IconClipboardCheck,
	"building-bank": IconBuildingBank,
	briefcase: IconBriefcase,
	certificate: IconCertificate,
	id: IconId,
	"user-check": IconUserCheck,
	users: IconUsers,
	"phone-call": IconPhoneCall,
	mail: IconMailbox,
	headset: IconHeadset,
};

export const SERVICE_ICON_NAMES = Object.keys(SERVICE_ICONS);

export const DEFAULT_SERVICE_ICON = IconFileText;

export function getServiceIcon(name: string | null | undefined): Icon {
	if (!name) return DEFAULT_SERVICE_ICON;
	return SERVICE_ICONS[name] ?? DEFAULT_SERVICE_ICON;
}
