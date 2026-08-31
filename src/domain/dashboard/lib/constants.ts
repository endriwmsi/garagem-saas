import {
	IconBolt,
	IconBriefcase,
	IconCar,
	IconClipboardList,
	IconLayoutDashboard,
	IconLayoutKanban,
	IconMessageCircle,
	IconNews,
	IconPackage,
	IconPlug,
	IconShieldCheck,
	IconTool,
	IconUserCircle,
	IconUsersGroup,
} from "@tabler/icons-react";
import type { NavItem } from "../types/dashboard";

// Todo usuário com acesso ao dashboard é da equipe da oficina — não existe
// mais portal de autosserviço pro cliente final (ele só recebe mensagem por
// WhatsApp).
export const NAV_ITEMS: NavItem[] = [
	{ title: "Dashboard", url: "/dashboard", icon: IconLayoutDashboard },
	{
		title: "Ordens de Serviço",
		url: "/gerenciar-ordens-servico",
		icon: IconClipboardList,
		permission: "ordens_servico:read",
	},
	{
		title: "CRM",
		url: "/gerenciar-crm",
		icon: IconLayoutKanban,
		permission: "ordens_servico:read",
	},
	{
		title: "Painel de Mecânicos",
		url: "/painel-mecanicos",
		icon: IconTool,
		permission: "ordens_servico:read",
	},
	{
		title: "Clientes",
		url: "/gerenciar-clientes",
		icon: IconUserCircle,
		permission: "clientes:read",
	},
	{
		title: "Veículos",
		url: "/gerenciar-veiculos",
		icon: IconCar,
		permission: "veiculos:read",
	},
	{
		title: "Peças",
		url: "/gerenciar-pecas",
		icon: IconPackage,
		permission: "pecas:read",
	},
	{
		title: "Serviços",
		url: "/gerenciar-servicos",
		icon: IconBriefcase,
		permission: "servicos:read",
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
		title: "Automações",
		url: "/gerenciar-automacoes",
		icon: IconBolt,
		permission: "automacoes:read",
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

export const DOCK_ITEMS: NavItem[] = [
	{ title: "Dashboard", url: "/dashboard", icon: IconLayoutDashboard },
	{
		title: "OS",
		url: "/gerenciar-ordens-servico",
		icon: IconClipboardList,
		permission: "ordens_servico:read",
	},
];
