"use client";

/* eslint-disable @next/next/no-img-element */
import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bell, LocateFixed, MapPin, Menu, Plus, RefreshCw, Search, UserRound, X } from "lucide-react";
import { normalizeAccountRole, type AccountRole } from "@/lib/roles";
import { buyerOnlyRoutes, sellerOnlyRoutes } from "@/lib/routes";
import { Sidebar } from "@/components/sidebar";
import { FindBotWidget } from "@/components/chat/findbot-widget";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { ensureUserProfile, fetchUserProfile, getRoleFromProfile, persistAccountRole } from "@/lib/auth";
import {
  createDetectedLocation,
  defaultLocationLabel,
  normalizeFindMeLocation,
  resolveLocationLabel,
  type FindMeLocation
} from "@/lib/location";
import {
  defaultUserAvatar,
  normalizeStoredUserProfile,
  userProfileStorageKey,
  type StoredUserProfile
} from "@/lib/user-profile";

type AppShellProps = {
  children: React.ReactNode;
};

function parseManualLocation(value: string, fallbackLabel: string): FindMeLocation | null {
  const cleanLocation = value.trim();
  if (!cleanLocation) return null;

  const coordinates = cleanLocation.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
  const label = cleanLocation.replace(/,?\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?/, "").trim();
  if (!coordinates) return { label: cleanLocation };

  return {
    label: label || fallbackLabel,
    latitude: Number(coordinates[1]),
    longitude: Number(coordinates[2])
  };
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [role, setRole] = useState<AccountRole>("buyer");
  const [profile, setProfile] = useState<StoredUserProfile>(() => normalizeStoredUserProfile());
  const [isSwitchingRole, setIsSwitchingRole] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [locationLabel, setLocationLabel] = useState(defaultLocationLabel);
  const [isLocationDialogOpen, setIsLocationDialogOpen] = useState(false);
  const [manualLocation, setManualLocation] = useState("");
  const [locationError, setLocationError] = useState("");
  const [isLocating, setIsLocating] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const isAuthPage = pathname === "/login" || pathname === "/registro";

  useEffect(() => {
    function readStoredProfile() {
      try {
        return normalizeStoredUserProfile(JSON.parse(window.localStorage.getItem(userProfileStorageKey) || "null"));
      } catch {
        return normalizeStoredUserProfile();
      }
    }

    async function syncRoleFromSession() {
      const rawStoredRole = window.localStorage.getItem("accountType");
      const storedRole = normalizeAccountRole(rawStoredRole);
      setRole(storedRole);
      setProfile((current) => ({ ...readStoredProfile(), role: current.role || storedRole }));

      try {
        const supabase = createSupabaseBrowserClient();
        const { data } = await supabase.auth.getSession();
        const user = data.session?.user;
        if (!user) {
          setRole(storedRole);
          setProfile((current) => ({ ...current, role: storedRole }));
          return;
        }

        const userProfile = (await fetchUserProfile(supabase, user.id)) || (await ensureUserProfile(supabase, user));
        const resolvedRole = rawStoredRole ? storedRole : getRoleFromProfile(userProfile, user);
        const nextProfile = normalizeStoredUserProfile({
          name: userProfile?.nombre_completo || String(user.user_metadata?.full_name || user.email?.split("@")[0] || "Usuario FindMe"),
          username: userProfile?.username || user.email?.split("@")[0] || "",
          email: userProfile?.email || user.email || "",
          phone: userProfile?.telefono || "",
          description: userProfile?.descripcion || "",
          avatar: userProfile?.avatar_url || String(user.user_metadata?.avatar_url || defaultUserAvatar(user.email || user.id)),
          role: resolvedRole
        });
        persistAccountRole(resolvedRole);
        setRole(resolvedRole);
        setProfile(nextProfile);
        window.localStorage.setItem(userProfileStorageKey, JSON.stringify(nextProfile));
      } catch (error) {
        console.warn("No se pudo sincronizar el rol:", error);
      }
    }

    function syncStoredRole() {
      setRole(normalizeAccountRole(window.localStorage.getItem("accountType")));
    }

    function syncStoredProfile() {
      setProfile(readStoredProfile());
    }

    const frame = window.requestAnimationFrame(syncRoleFromSession);
    window.addEventListener("storage", syncStoredRole);
    window.addEventListener("findme:role-change", syncStoredRole);
    window.addEventListener("storage", syncStoredProfile);
    window.addEventListener("findme:profile-change", syncStoredProfile);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("storage", syncStoredRole);
      window.removeEventListener("findme:role-change", syncStoredRole);
      window.removeEventListener("storage", syncStoredProfile);
      window.removeEventListener("findme:profile-change", syncStoredProfile);
    };
  }, []);

  useEffect(() => {
    document.body.classList.remove("account-buyer", "account-seller");
    document.body.classList.add(role === "seller" ? "account-seller" : "account-buyer");
  }, [role]);

  useEffect(() => {
    if (role === "buyer" && sellerOnlyRoutes.some((route) => pathname.startsWith(route))) {
      router.replace("/");
    }

    if (role === "seller" && buyerOnlyRoutes.some((route) => pathname.startsWith(route))) {
      router.replace("/");
    }
  }, [pathname, role, router]);

  useEffect(() => {
    function closeWithEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsMobileSidebarOpen(false);
        setIsLocationDialogOpen(false);
        setIsNotificationsOpen(false);
      }
    }

    window.addEventListener("keydown", closeWithEscape);
    return () => window.removeEventListener("keydown", closeWithEscape);
  }, []);

  useEffect(() => {
    function readStoredLocation() {
      try {
        const rawLocation = window.localStorage.getItem("findmeLocation");
        if (!rawLocation) return;
        const parsed = normalizeFindMeLocation(JSON.parse(rawLocation) as Partial<FindMeLocation>);
        setLocationLabel(parsed.label);
        window.localStorage.setItem("findmeLocation", JSON.stringify(parsed));
      } catch (error) {
        console.warn("No se pudo leer la ubicacion guardada:", error);
      }
    }

    function syncLocation(event: Event) {
      const customEvent = event as CustomEvent<Partial<FindMeLocation>>;
      const nextLocation = normalizeFindMeLocation(customEvent.detail || {}, locationLabel);
      setLocationLabel(nextLocation.label);
      window.localStorage.setItem("findmeLocation", JSON.stringify(nextLocation));
    }

    const frame = window.requestAnimationFrame(readStoredLocation);
    window.addEventListener("findme:location-change", syncLocation);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("findme:location-change", syncLocation);
    };
  }, [locationLabel]);

  const roleText = useMemo(() => (role === "seller" ? "Vista vendedor" : "Vista comprador"), [role]);
  const nextRoleText = useMemo(() => (role === "seller" ? "Cambiar a comprador" : "Cambiar a vendedor"), [role]);
  const notifications = useMemo(() => role === "seller"
    ? [
      "Tienes 3 visitas nuevas en tu local.",
      "Un producto publicado recibio una consulta.",
      `Tu ubicacion activa es ${locationLabel}.`
    ]
    : [
      "Hay productos nuevos cerca de tu zona.",
      "Recuerda acordar entregas en puntos seguros.",
      `Tu ubicacion activa es ${locationLabel}.`
    ], [locationLabel, role]);

  async function signOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    persistAccountRole("buyer");
    setRole("buyer");
    router.push("/login");
  }

  function handleSearch(event: ChangeEvent<HTMLInputElement>) {
    window.dispatchEvent(new CustomEvent("findme:catalog-search", { detail: { query: event.target.value } }));
  }

  function toggleSidebar() {
    if (window.matchMedia("(max-width: 860px)").matches) {
      setIsMobileSidebarOpen((isOpen) => !isOpen);
      return;
    }

    setIsSidebarCollapsed((isCollapsed) => !isCollapsed);
  }

  function persistLocation(location: FindMeLocation) {
    const normalizedLocation = normalizeFindMeLocation(location, locationLabel);
    window.localStorage.setItem("findmeLocation", JSON.stringify(normalizedLocation));
    setLocationLabel(normalizedLocation.label);
    window.dispatchEvent(new CustomEvent("findme:location-change", { detail: normalizedLocation }));
  }

  function openManualLocation() {
    setManualLocation(locationLabel);
    setLocationError("");
    setIsLocationDialogOpen(true);
  }

  function saveManualLocation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextLocation = parseManualLocation(manualLocation, locationLabel);
    if (!nextLocation) {
      setLocationError("Escribe una colonia, municipio o coordenadas validas.");
      return;
    }

    persistLocation(nextLocation);
    setIsLocationDialogOpen(false);
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setLocationError("Tu navegador no permite detectar ubicacion exacta.");
      return;
    }

    setIsLocating(true);
    setLocationError("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        void (async () => {
          const label = await resolveLocationLabel(position.coords.latitude, position.coords.longitude);
          persistLocation(createDetectedLocation(position.coords.latitude, position.coords.longitude, position.coords.accuracy, label));
          setIsLocating(false);
          setIsLocationDialogOpen(false);
        })();
      },
      (error) => {
        setLocationError(error.message || "No se pudo detectar tu ubicacion.");
        setIsLocating(false);
      },
      { enableHighAccuracy: true, maximumAge: 60000, timeout: 12000 }
    );
  }

  async function toggleAccountRole() {
    const nextRole: AccountRole = role === "seller" ? "buyer" : "seller";
    setIsSwitchingRole(true);
    persistAccountRole(nextRole);
    setRole(nextRole);

    try {
      const supabase = createSupabaseBrowserClient();
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;

      if (user) {
        await supabase
          .from("usuarios")
          .update({ tipo_cuenta: nextRole })
          .eq("id", user.id);
      }
    } catch (error) {
      console.warn("No se pudo actualizar el rol en Supabase:", error);
    } finally {
      setIsSwitchingRole(false);
      router.push(nextRole === "seller" ? "/vendedor/dashboard" : "/");
    }
  }

  if (isAuthPage) {
    return children;
  }

  return (
    <>
      <header className={`topbar ${isSidebarCollapsed ? "sidebar-collapsed" : ""}`}>
        <button
          className="sidebar-menu-btn"
          type="button"
          onClick={toggleSidebar}
          aria-label={isMobileSidebarOpen ? "Cerrar menu" : "Abrir menu"}
          aria-expanded={isMobileSidebarOpen}
        >
          {isMobileSidebarOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        <button
          className="brand"
          type="button"
          onClick={() => {
            setIsMobileSidebarOpen(false);
            router.push("/");
          }}
        >
          <span className="brand-badge">F</span>
          <span className="brand-text">FindMe!</span>
        </button>

        <div className="topbar-inner">
          <label className="searchbar">
            <Search aria-hidden="true" size={18} />
            <input placeholder="Buscar productos, marcas, vendedores..." onChange={handleSearch} />
          </label>
          <button className="location-chip" type="button" onClick={openManualLocation}>
            <MapPin size={18} /> {locationLabel}
          </button>
          {role === "seller" ? (
            <button className="pill-btn primary sell-btn" type="button" onClick={() => router.push("/vendedor/publicar-producto")}>
              <Plus size={18} /> Vender
            </button>
          ) : null}
          <button
            className="pill-btn role-toggle-btn"
            type="button"
            onClick={toggleAccountRole}
            title={nextRoleText}
            disabled={isSwitchingRole}
          >
            {isSwitchingRole ? <RefreshCw size={18} className="spin-icon" /> : <UserRound size={18} />}
            {roleText}
          </button>
          <button className="profile-chip" type="button" onClick={() => router.push("/perfil")} aria-label="Abrir perfil">
            <img src={profile.avatar} alt="" />
            <span>{profile.name}</span>
          </button>
          <div className="notification-wrap">
            <button
              className={`icon-btn ${isNotificationsOpen ? "active" : ""}`}
              type="button"
              aria-label="Notificaciones"
              aria-expanded={isNotificationsOpen}
              onClick={() => setIsNotificationsOpen((isOpen) => !isOpen)}
            >
              <Bell size={18} />
              <span className="badge" />
            </button>
            {isNotificationsOpen ? (
              <div className="notifications-panel" role="dialog" aria-label="Notificaciones">
                <div className="notifications-head">
                  <strong>Notificaciones</strong>
                  <button type="button" onClick={() => setIsNotificationsOpen(false)} aria-label="Cerrar notificaciones">
                    <X size={16} />
                  </button>
                </div>
                <div className="notifications-list">
                  {notifications.map((notification) => (
                    <button type="button" key={notification} onClick={() => setIsNotificationsOpen(false)}>
                      <span />
                      {notification}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <div className={`layout ${isSidebarCollapsed ? "sidebar-collapsed" : ""} ${isMobileSidebarOpen ? "sidebar-open" : ""}`}>
        <button
          className="sidebar-backdrop"
          type="button"
          aria-label="Cerrar menu"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
        <Sidebar role={role} onSignOut={signOut} onNavigate={() => setIsMobileSidebarOpen(false)} />
        <main className="main">{children}</main>
      </div>

      <FindBotWidget />

      {isLocationDialogOpen ? (
        <div className="upgrade-modal show location-modal" role="presentation">
          <form className="upgrade-dialog location-dialog" onSubmit={saveManualLocation}>
            <button className="modal-close" type="button" onClick={() => setIsLocationDialogOpen(false)} aria-label="Cerrar ubicacion">
              <X size={18} />
            </button>
            <MapPin size={24} />
            <h2>Ubicacion exacta</h2>
            <p>Escribe tu colonia y municipio, o agrega coordenadas como 19.5585,-99.2616.</p>
            <label className="location-field">
              <span>Colonia, municipio o coordenadas</span>
              <input
                value={manualLocation}
                onChange={(event) => setManualLocation(event.target.value)}
                placeholder="Centro, Atizapan de Zaragoza"
                autoFocus
              />
            </label>
            {locationError ? <div className="location-error">{locationError}</div> : null}
            <div className="modal-actions location-actions">
              <button className="secondary-light-action" type="button" onClick={useCurrentLocation} disabled={isLocating}>
                {isLocating ? <RefreshCw size={17} className="spin-icon" /> : <LocateFixed size={17} />}
                {isLocating ? "Detectando..." : "Usar GPS"}
              </button>
              <button className="primary-action" type="submit">Guardar ubicacion</button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
