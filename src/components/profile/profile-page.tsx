"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Box,
  CalendarClock,
  Compass,
  Eye,
  Heart,
  MapPin,
  MessageCircle,
  PackagePlus,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  TrendingUp
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { formatCurrency } from "@/lib/products";
import { normalizeAccountRole, type AccountRole } from "@/lib/roles";
import { defaultLocalBusinessProfile, localProfileStorageKey, normalizeLocalProfile, type LocalBusinessProfile } from "@/lib/local-profile";
import { defaultUserAvatar, normalizeStoredUserProfile, userProfileStorageKey } from "@/lib/user-profile";
import styles from "./profile-experience.module.css";

type ProfileView = {
  name: string;
  username: string;
  email: string;
  phone: string;
  description: string;
  role: AccountRole;
  avatar: string;
};

const fallbackProfile: ProfileView = {
  name: "Usuario FindMe",
  username: "findme_local",
  email: "demo@findme.local",
  phone: "55 0000 0000",
  description: "Perfil local preparado para comprar y vender cerca de tu zona.",
  role: "buyer",
  avatar: defaultUserAvatar("findme_local")
};

type SellerProductSummary = {
  id: string;
  title: string;
  price: number;
  status: string;
  image: string;
};

const buyerCoverImage = "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1400&q=80";
const fallbackProductThumb = "https://images.unsplash.com/photo-1586864387789-628af9feed72?auto=format&fit=crop&w=500&q=80";

export function ProfilePage() {
  const [profile, setProfile] = useState<ProfileView>(fallbackProfile);
  const [localProfile, setLocalProfile] = useState<LocalBusinessProfile>(defaultLocalBusinessProfile);
  const [productCount, setProductCount] = useState(0);
  const [publishedValue, setPublishedValue] = useState(0);
  const [recentProducts, setRecentProducts] = useState<SellerProductSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProfile() {
      setLoading(true);

      try {
        const storedLocal = JSON.parse(window.localStorage.getItem(localProfileStorageKey) || "null") as Partial<LocalBusinessProfile> | null;
        if (storedLocal) setLocalProfile(normalizeLocalProfile(storedLocal));
      } catch {
        setLocalProfile(defaultLocalBusinessProfile);
      }

      try {
        const storedProfile = normalizeStoredUserProfile(JSON.parse(window.localStorage.getItem(userProfileStorageKey) || "null"));
        setProfile((current) => ({
          ...current,
          name: storedProfile.name || current.name,
          username: storedProfile.username || current.username,
          email: storedProfile.email || current.email,
          phone: storedProfile.phone || current.phone,
          description: storedProfile.description || current.description,
          avatar: storedProfile.avatar || current.avatar,
          role: storedProfile.role || normalizeAccountRole(window.localStorage.getItem("accountType"))
        }));
      } catch {
        setProfile((current) => ({ ...current, role: normalizeAccountRole(window.localStorage.getItem("accountType")) }));
      }

      try {
        const supabase = createSupabaseBrowserClient();
        const {
          data: { user }
        } = await supabase.auth.getUser();

        const storedRole = normalizeAccountRole(window.localStorage.getItem("accountType"));
        if (!user) {
          setProfile((current) => ({ ...current, role: storedRole }));
          return;
        }

        const { data } = await supabase
          .from("usuarios")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();

        const resolvedRole = normalizeAccountRole(data?.tipo_cuenta || user.user_metadata?.tipo_cuenta || storedRole);
        const nextProfile = {
          name: data?.nombre_completo || String(user.user_metadata?.full_name || user.email?.split("@")[0] || "Usuario FindMe"),
          username: data?.username || user.email?.split("@")[0] || "findme",
          email: data?.email || user.email || "",
          phone: data?.telefono || "",
          description: data?.descripcion || (resolvedRole === "seller" ? "Vendedor local en FindMe." : "Comprador local en FindMe."),
          role: resolvedRole,
          avatar: data?.avatar_url || String(user.user_metadata?.avatar_url || defaultUserAvatar(user.email || user.id))
        };
        setProfile(nextProfile);
        window.localStorage.setItem(userProfileStorageKey, JSON.stringify(normalizeStoredUserProfile(nextProfile)));

        if (resolvedRole === "seller") {
          const { data: products } = await supabase
            .from("productos")
            .select("id,titulo,precio,estado,imagen_url")
            .eq("vendedor_id", user.id)
            .order("creado_en", { ascending: false });

          setProductCount(products?.length || 0);
          setPublishedValue((products || []).reduce((sum, product) => sum + Number(product.precio || 0), 0));
          setRecentProducts((products || []).slice(0, 3).map((product) => ({
            id: String(product.id),
            title: product.titulo || "Producto sin titulo",
            price: Number(product.precio || 0),
            status: product.estado || "disponible",
            image: product.imagen_url || fallbackProductThumb
          })));

          const { data: local } = await supabase
            .from("negocios_locales")
            .select("*")
            .eq("user_id", user.id)
            .limit(1)
            .maybeSingle();

          if (local) {
            setLocalProfile(normalizeLocalProfile({
              id: local.id,
              name: local.nombre || undefined,
              category: local.categoria || undefined,
              description: local.descripcion || undefined,
              municipality: local.municipio || undefined,
              rating: Number(local.calificacion || 4.8),
              logo: local.logo_url || undefined,
              banner: local.banner_url || undefined,
              phone: local.telefono || undefined,
              address: local.direccion || undefined,
              schedule: local.horario || undefined
            }));
          }
        }
      } catch (error) {
        console.warn("Perfil cargado con datos locales:", error);
        setProfile((current) => ({ ...current, role: normalizeAccountRole(window.localStorage.getItem("accountType")) }));
      } finally {
        setLoading(false);
      }
    }

    void loadProfile();
  }, []);

  const isSeller = profile.role === "seller";
  const sellerViews = Math.max(320, productCount * 210 + 320);
  const sellerLeads = Math.max(18, productCount * 5 + 18);
  const heroImage = isSeller ? localProfile.banner : buyerCoverImage;
  const metrics = useMemo(() => [
    { label: isSeller ? "Productos activos" : "Favoritos", value: isSeller ? productCount : 8, icon: isSeller ? Box : Heart },
    { label: isSeller ? "Vistas del negocio" : "Chats abiertos", value: isSeller ? sellerViews.toLocaleString("es-MX") : 3, icon: isSeller ? Eye : MessageCircle },
    { label: isSeller ? "Mensajes recibidos" : "Locales vistos", value: isSeller ? sellerLeads : 5, icon: isSeller ? MessageCircle : Compass },
    { label: isSeller ? "Valor publicado" : "Calificacion", value: isSeller ? formatCurrency(publishedValue) : "5.0", icon: isSeller ? TrendingUp : Star }
  ], [isSeller, productCount, publishedValue, sellerLeads, sellerViews]);

  return (
    <section className={styles.profilePage}>
      <header className={styles.profileHero}>
        <img className={styles.profileHeroImage} src={heroImage} alt="" aria-hidden="true" />
        <div className={styles.profileHeroShade} />
        <Link className={styles.editProfileButton} href="/configuracion"><Settings size={17} /> Editar perfil</Link>
        <div className={styles.profileHeaderRow}>
          <div className={styles.profileAvatar}>
            <img src={profile.avatar} alt={profile.name} />
          </div>
          <div className={styles.profileHeroCopy}>
            <span className={styles.accountBadge}>
              {isSeller ? <Store size={15} /> : <ShoppingBag size={15} />}
              {isSeller ? "Cuenta de vendedor" : "Cuenta de comprador"}
            </span>
            <h1>{profile.name}</h1>
            <p>{loading ? "Cargando perfil..." : profile.description}</p>
            <small>@{profile.username} · {profile.email || "sin correo visible"}{profile.phone ? ` · ${profile.phone}` : ""}</small>
          </div>
        </div>
      </header>

      <section className={styles.profileMetrics}>
        {metrics.map(({ label, value, icon: Icon }) => (
          <article className={styles.metricCard} key={label}>
            <Icon size={20} />
            <strong>{value}</strong>
            <span>{label}</span>
          </article>
        ))}
      </section>

      {isSeller ? (
        <>
          <section className={styles.dashboardPanel}>
            <div className={styles.dashboardHeader}>
              <div>
                <span className="eyebrow"><BarChart3 size={16} /> Vendedor</span>
                <h2>Interaccion del negocio</h2>
                <p>Vista rapida del desempeno comercial y las publicaciones activas.</p>
              </div>
              <Link className="primary-action" href="/vendedor/publicar-producto"><PackagePlus size={17} /> Publicar</Link>
            </div>
            <div className={styles.sellerChart} aria-label="Grafica de interaccion del negocio">
              {[55, 72, 44, 82, 68, 94].map((height, index) => (
                <span className={styles.chartBar} style={{ height: `${height}%` }} key={`${height}-${index}`} />
              ))}
            </div>
          </section>

          <section className={styles.sellerGrid}>
            <article className={styles.panel}>
              <h2 className={styles.panelTitle}>Mi local</h2>
              <div className={styles.miniLocalPreview}>
                <img src={localProfile.logo} alt={localProfile.name} />
                <div>
                  <strong>{localProfile.name}</strong>
                  <span>{localProfile.category} · {localProfile.municipality}</span>
                  <p>{localProfile.description}</p>
                </div>
              </div>
              <div className={styles.actions}>
                <Link className="secondary-action" href="/local"><Store size={17} /> Ver local</Link>
                <Link className="secondary-action" href="/configuracion"><Settings size={17} /> Configurar</Link>
              </div>
            </article>

            <article className={styles.panel}>
              <h2 className={styles.panelTitle}>Herramientas de venta</h2>
              <div className={styles.sellerToolLinks}>
                <Link href="/vendedor/publicar-producto"><PackagePlus size={17} /> Subir producto</Link>
                <Link href="/vendedor/autopublicador-ia"><Sparkles size={17} /> Auto Publicador IA</Link>
                <Link href="/vendedor/programadas"><CalendarClock size={17} /> Programadas</Link>
              </div>
            </article>
          </section>

          <section className={styles.panel}>
            <div className={styles.dashboardHeader}>
              <div>
                <h2 className={styles.panelTitle}>Publicaciones de mi negocio</h2>
                <p>Resumen de productos activos y pendientes de seguimiento.</p>
              </div>
              <Link className="secondary-action" href="/vendedor/productos">Ver mis productos</Link>
            </div>
            {recentProducts.length ? (
              <div className={styles.profileProducts}>
                {recentProducts.map((product) => (
                  <Link className={styles.profileProductCard} href={`/productos/${product.id}`} key={product.id}>
                    <img src={product.image} alt={product.title} />
                    <span>{product.status}</span>
                    <strong>{product.title}</strong>
                    <small>{formatCurrency(product.price)}</small>
                  </Link>
                ))}
              </div>
            ) : (
              <div className={styles.emptyState}>
                <PackagePlus size={30} />
                <h3>Aun no tienes productos</h3>
                <p>Publica tu primer producto para comenzar a generar metricas del negocio.</p>
                <Link className="primary-action" href="/vendedor/publicar-producto">Publicar producto</Link>
              </div>
            )}
          </section>
        </>
      ) : (
        <section className={styles.panel}>
          <div className={styles.dashboardHeader}>
            <div>
              <h2 className={styles.panelTitle}>Actividad reciente</h2>
              <p>Como comprador veras aqui favoritos, mensajes y puntos seguros consultados.</p>
            </div>
          </div>
          <div className={styles.buyerActivityGrid}>
            <article>
              <Heart size={20} />
              <strong>Guardados listos</strong>
              <span>Compara productos cercanos antes de contactar al vendedor.</span>
            </article>
            <article>
              <ShieldCheck size={20} />
              <strong>Entrega segura</strong>
              <span>Acuerda entregas en lugares iluminados y concurridos.</span>
            </article>
            <article>
              <MapPin size={20} />
              <strong>Exploracion local</strong>
              <span>Usa tu zona para ver productos disponibles cerca.</span>
            </article>
          </div>
          <div className={styles.actions}>
            <Link className="primary-action" href="/explorar-cerca">Explorar cerca</Link>
            <Link className="secondary-action" href="/favoritos">Favoritos</Link>
            <Link className="secondary-action" href="/puntos-seguros">Puntos seguros</Link>
          </div>
        </section>
      )}
    </section>
  );
}
