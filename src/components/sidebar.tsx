"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { appRoutes, type AppRoute } from "@/lib/routes";
import type { AccountRole } from "@/lib/roles";

type SidebarProps = {
  role: AccountRole;
  onSignOut: () => void;
  onNavigate?: () => void;
};

const groups: Array<{ id: AppRoute["group"]; title: string }> = [
  { id: "main", title: "Navegacion" },
  { id: "seller-ai", title: "Automatizacion con IA" },
  { id: "tools", title: "Herramientas" }
];

export function Sidebar({ role, onSignOut, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const visibleRoutes = appRoutes.filter((route) => !route.roles || route.roles.includes(role));

  return (
    <aside className="sidebar">
      {groups.map((group) => {
        const routes = visibleRoutes.filter((route) => route.group === group.id);
        if (!routes.length) return null;

        return (
          <section className="section" key={group.id}>
            <h4>{group.title}</h4>
            <nav className="nav-list" aria-label={group.title}>
              {routes.map((route) => {
                const Icon = route.icon;
                const active = pathname === route.href || (route.href !== "/" && pathname.startsWith(route.href));

                return (
                  <Link className={`nav-item ${active ? "active" : ""}`} href={route.href} key={route.href} onClick={onNavigate}>
                    <Icon size={19} aria-hidden="true" />
                    <span>{route.label}</span>
                  </Link>
                );
              })}
            </nav>
          </section>
        );
      })}

      <section className="section">
        <button className="nav-item logout-button" type="button" onClick={onSignOut}>
          <LogOut size={19} aria-hidden="true" />
          <span>Cerrar sesion</span>
        </button>
      </section>
    </aside>
  );
}
