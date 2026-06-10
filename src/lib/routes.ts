import {
  Bot,
  Box,
  CalendarClock,
  ChartNoAxesCombined,
  Compass,
  Crown,
  Heart,
  Home,
  Megaphone,
  MessageCircle,
  PackagePlus,
  Search,
  Settings,
  ShieldHalf,
  Sparkles,
  Store,
  UserRound,
  Users
} from "lucide-react";
import type { AccountRole } from "@/lib/roles";

export type AppRoute = {
  href: string;
  label: string;
  icon: typeof Home;
  roles?: AccountRole[];
  group?: "main" | "seller-ai" | "tools";
};

export const appRoutes: AppRoute[] = [
  { href: "/", label: "Inicio", icon: Home, group: "main" },
  { href: "/explorar-cerca", label: "Explorar cerca", icon: Compass, roles: ["buyer"], group: "main" },
  { href: "/chat", label: "Mensajes", icon: MessageCircle, group: "main" },
  { href: "/favoritos", label: "Favoritos", icon: Heart, roles: ["buyer"], group: "main" },
  { href: "/busqueda-avanzada", label: "Busqueda avanzada", icon: Search, roles: ["buyer"], group: "main" },
  { href: "/puntos-seguros", label: "Puntos seguros", icon: ShieldHalf, roles: ["buyer"], group: "main" },
  { href: "/vendedor/productos", label: "Mis productos", icon: Box, roles: ["seller"], group: "main" },
  { href: "/vendedor/publicar-producto", label: "Subir producto", icon: PackagePlus, roles: ["seller"], group: "main" },
  { href: "/vendedor/dashboard", label: "Dashboard vendedor", icon: ChartNoAxesCombined, roles: ["seller"], group: "main" },
  { href: "/vendedor/autopublicador-ia", label: "Auto Publicador IA", icon: Sparkles, roles: ["seller"], group: "seller-ai" },
  { href: "/vendedor/banners-ia", label: "Banners IA", icon: Megaphone, roles: ["seller"], group: "seller-ai" },
  { href: "/vendedor/programadas", label: "Publicaciones programadas", icon: CalendarClock, roles: ["seller"], group: "seller-ai" },
  { href: "/vendedor/plantillas", label: "Plantillas IA", icon: Bot, roles: ["seller"], group: "seller-ai" },
  { href: "/vendedor/planes", label: "Planes", icon: Crown, roles: ["seller"], group: "seller-ai" },
  { href: "/vendedor/clientes", label: "Clientes", icon: Users, roles: ["seller"], group: "tools" },
  { href: "/local", label: "Mi local", icon: Store, roles: ["seller"], group: "tools" },
  { href: "/perfil", label: "Perfil", icon: UserRound, group: "tools" },
  { href: "/configuracion", label: "Configuracion", icon: Settings, group: "tools" }
];

export const sellerOnlyRoutes = [
  "/vendedor/productos",
  "/vendedor/publicar-producto",
  "/vendedor/dashboard",
  "/vendedor/autopublicador-ia",
  "/vendedor/banners-ia",
  "/vendedor/programadas",
  "/vendedor/plantillas",
  "/vendedor/planes",
  "/vendedor/clientes"
];
export const buyerOnlyRoutes = ["/explorar-cerca", "/favoritos", "/busqueda-avanzada", "/puntos-seguros"];
