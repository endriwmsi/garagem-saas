import {
	IconAffiliate,
	IconBriefcase,
	IconBuilding,
	IconCash,
	IconCreditCard,
	IconFileText,
	IconLayoutDashboard,
	IconLayoutGrid,
	IconMessageCircle,
	IconNews,
	IconPlayerPlay,
	IconPlug,
	IconSearch,
	IconSend,
	IconShieldCheck,
	IconSpeakerphone,
	IconTicket,
	IconUserPlus,
	IconUsers,
	IconUsersGroup,
	IconVideo,
	IconWallet,
} from "@tabler/icons-react";
import type { NavItem } from "../types/dashboard";

export const SEAT_NAV_ITEMS: NavItem[] = [
	{ title: "Dashboard", url: "/dashboard", icon: IconLayoutDashboard },
	{
		title: "Associações",
		url: "/gerenciar-associacoes",
		icon: IconBuilding,
		permission: "servicos:read",
	},
	{
		title: "Ações",
		url: "/gerenciar-acoes",
		icon: IconSpeakerphone,
		permission: "acoes:read",
	},
	{
		title: "Serviços",
		url: "/gerenciar-servicos",
		icon: IconBriefcase,
		permission: "servicos:read",
	},
	{ title: "Aulas", url: "/aulas", icon: IconPlayerPlay },
	{
		title: "Gerenciar aulas",
		url: "/gerenciar-aulas",
		icon: IconVideo,
		permission: "aulas:read",
	},
	{
		title: "Solicitações",
		url: "/gerenciar-solicitacoes",
		icon: IconSend,
		permission: "envios:read",
	},
	{
		title: "Clientes",
		url: "/gerenciar-clientes",
		icon: IconFileText,
		permission: "fichas:read",
	},
	{
		title: "Usuários",
		url: "/gerenciar-usuarios",
		icon: IconUsers,
		permission: "usuarios:read",
	},
	{
		title: "Cupons",
		url: "/gerenciar-cupons",
		icon: IconTicket,
		permission: "financeiro:read",
	},
	{
		title: "Financeiro",
		url: "/controle-financeiro",
		icon: IconCash,
		permission: "financeiro:read",
	},
	{
		title: "Planos",
		url: "/gerenciar-planos",
		icon: IconCreditCard,
		permission: "planos:read",
	},
	{
		title: "Roles",
		url: "/gerenciar-roles",
		icon: IconShieldCheck,
		permission: "seats:read",
	},
	{
		title: "Minha Equipe",
		url: "/gerenciar-equipe",
		icon: IconUsersGroup,
		permission: "seats:read",
	},
	{
		title: "Rede de Indicações",
		url: "/gerenciar-rede",
		icon: IconAffiliate,
		permission: "rede:read",
	},
	{
		title: "Integrações",
		url: "/integracoes",
		icon: IconPlug,
		permission: "configuracoes:manage",
	},
	{
		title: "Changelog",
		url: "/changelog-admin",
		icon: IconNews,
		permission: "conteudo:manage",
	},
	{
		title: "Feedback",
		url: "/feedback-admin",
		icon: IconMessageCircle,
		permission: "conteudo:manage",
	},
];

export const MEMBER_NAV_ITEMS: NavItem[] = [
	{ title: "Inicio", url: "/dashboard", icon: IconLayoutDashboard },
	{ title: "Serviços", url: "/servicos", icon: IconLayoutGrid },
	{ title: "Aulas", url: "/aulas", icon: IconPlayerPlay },
	{ title: "Minhas solicitações", url: "/solicitacoes", icon: IconSend },
	{ title: "Minha rede", url: "/minha-rede", icon: IconUserPlus },
	{ title: "Meu saldo", url: "/saldo", icon: IconWallet },
	{ title: "Consulta Status", url: "/consulta-publica", icon: IconSearch },
	{
		title: "Assinatura",
		url: "/configuracoes",
		icon: IconCreditCard,
		search: { tab: "assinatura" },
	},
];

export const SEAT_DOCK_ITEMS: NavItem[] = [
	{ title: "Dashboard", url: "/dashboard", icon: IconLayoutDashboard },
	{
		title: "Ações",
		url: "/gerenciar-acoes",
		icon: IconSpeakerphone,
		permission: "acoes:read",
	},
	{
		title: "Solicitações",
		url: "/gerenciar-solicitacoes",
		icon: IconSend,
		permission: "envios:read",
	},
	{
		title: "Clientes",
		url: "/gerenciar-clientes",
		icon: IconFileText,
		permission: "fichas:read",
	},
];

export const MEMBER_DOCK_ITEMS: NavItem[] = [
	{ title: "Dashboard", url: "/dashboard", icon: IconLayoutDashboard },
	{ title: "Serviços", url: "/servicos", icon: IconLayoutGrid },
	{ title: "Solicitações", url: "/solicitacoes", icon: IconSend },
	{ title: "Indicações", url: "/indicacoes", icon: IconUserPlus },
];
