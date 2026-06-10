"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { CSSProperties, FormEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, Bookmark, CircleCheck, Clock, MapPin, MessageCircle, Save, Search, Settings, Share2, ShieldCheck, Star, Store, X } from "lucide-react";
import { fallbackProducts, normalizeText } from "@/lib/catalog-data";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { normalizeAccountRole, type AccountRole } from "@/lib/roles";
import {
  defaultLocalBusinessProfile,
  localProfileStorageKey,
  normalizeLocalProfile,
  slugifyLocalName,
  type LocalBusinessProfile
} from "@/lib/local-profile";

type LocalTab = "catalogo" | "informacion" | "ubicacion" | "resenas";

const localProducts = [
  fallbackProducts[0],
  {
    ...fallbackProducts[1],
    id: "demo-pintura",
    title: "Pintura vinilica blanca 4L",
    description: "Pintura para interiores, ideal para retoques y mantenimiento.",
    price: 360,
    category: "Pintura",
    condition: "Nuevo",
    image: "https://images.unsplash.com/photo-1580136579312-94651dfd596d?w=800"
  },
  {
    ...fallbackProducts[2],
    id: "demo-llaves",
    title: "Juego de llaves mixtas",
    description: "Set practico para reparaciones y taller.",
    price: 450,
    category: "Ferreteria",
    condition: "Nuevo",
    image: "https://images.unsplash.com/photo-1586864387967-d02ef85d93e8?w=800"
  }
];

const reviews = [
  { name: "Mariana G.", rating: 5, text: "Me atendieron rapido y el producto estaba tal como lo describieron." },
  { name: "Luis R.", rating: 5, text: "Buen trato, precios claros y entrega sin complicaciones." },
  { name: "Daniela M.", rating: 4, text: "El catalogo ayuda mucho para saber que tienen antes de ir." }
];

export function LocalProfile() {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const [localInfo, setLocalInfo] = useState<LocalBusinessProfile>(defaultLocalBusinessProfile);
  const [localDraft, setLocalDraft] = useState<LocalBusinessProfile>(defaultLocalBusinessProfile);
  const [role, setRole] = useState<AccountRole>("buyer");
  const [isPublicLocal, setIsPublicLocal] = useState(false);
  const [isEditingLocal, setIsEditingLocal] = useState(false);
  const [isSavingLocal, setIsSavingLocal] = useState(false);
  const [activeTab, setActiveTab] = useState<LocalTab>("catalogo");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [sort, setSort] = useState("recent");
  const [saved, setSaved] = useState(false);
  const [toast, setToast] = useState("");
  const canEditLocal = role === "seller" && !isPublicLocal;

  const categories = useMemo(() => ["Todas", ...Array.from(new Set(localProducts.map((product) => product.category)))], []);
  const visibleProducts = useMemo(() => {
    const normalizedQuery = normalizeText(query);
    const filtered = localProducts.filter((product) => {
      const matchesQuery = !normalizedQuery || normalizeText(`${product.title} ${product.description} ${product.category}`).includes(normalizedQuery);
      const matchesCategory = category === "Todas" || product.category === category;
      return matchesQuery && matchesCategory;
    });

    return [...filtered].sort((a, b) => {
      if (sort === "price_asc") return a.price - b.price;
      if (sort === "price_desc") return b.price - a.price;
      return 0;
    });
  }, [category, query, sort]);

  useEffect(() => {
    function syncRole() {
      setRole(normalizeAccountRole(window.localStorage.getItem("accountType")));
    }

    syncRole();
    window.addEventListener("storage", syncRole);
    window.addEventListener("findme:role-change", syncRole);
    return () => {
      window.removeEventListener("storage", syncRole);
      window.removeEventListener("findme:role-change", syncRole);
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    function lockPageScroll(event: WheelEvent) {
      event.preventDefault();
      event.stopPropagation();
    }

    map.addEventListener("wheel", lockPageScroll, { passive: false });
    return () => map.removeEventListener("wheel", lockPageScroll);
  }, [activeTab]);

  useEffect(() => {
    function applyLocalProfile(nextLocal: LocalBusinessProfile, cache = false) {
      setLocalInfo(nextLocal);
      setLocalDraft(nextLocal);
      if (cache) window.localStorage.setItem(localProfileStorageKey, JSON.stringify(nextLocal));
    }

    function syncLocalProfile() {
      try {
        const stored = JSON.parse(window.localStorage.getItem(localProfileStorageKey) || "null") as Partial<LocalBusinessProfile> | null;
        if (stored) applyLocalProfile(normalizeLocalProfile(stored));
      } catch {
        applyLocalProfile(defaultLocalBusinessProfile);
      }
    }

    async function loadRemoteLocal() {
      const params = new URLSearchParams(window.location.search);
      const requestedLocalId = params.get("negocio") || "";
      const requestedLocalSlug = params.get("slug") || "";
      const hasRequestedLocal = Boolean(requestedLocalId || requestedLocalSlug);
      setIsPublicLocal(hasRequestedLocal);

      if (!hasRequestedLocal) syncLocalProfile();

      try {
        const supabase = createSupabaseBrowserClient();

        if (hasRequestedLocal) {
          const query = supabase
            .from("negocios_locales")
            .select("*")
            .limit(1);

          const { data } = requestedLocalId
            ? await query.eq("id", requestedLocalId).maybeSingle()
            : await query.eq("slug", requestedLocalSlug).maybeSingle();

          if (data) {
            applyLocalProfile(normalizeLocalProfile({
              id: data.id,
              name: data.nombre || undefined,
              category: data.categoria || undefined,
              description: data.descripcion || undefined,
              municipality: data.municipio || undefined,
              rating: Number(data.calificacion || defaultLocalBusinessProfile.rating),
              logo: data.logo_url || undefined,
              banner: data.banner_url || undefined,
              phone: data.telefono || undefined,
              address: data.direccion || undefined,
              schedule: data.horario || undefined
            }));
            return;
          }
        }

        const {
          data: { user }
        } = await supabase.auth.getUser();

        if (!user) return;

        const { data } = await supabase
          .from("negocios_locales")
          .select("*")
          .eq("user_id", user.id)
          .limit(1)
          .maybeSingle();

        if (data) {
          const nextLocal = normalizeLocalProfile({
            id: data.id,
            name: data.nombre || undefined,
            category: data.categoria || undefined,
            description: data.descripcion || undefined,
            municipality: data.municipio || undefined,
            rating: Number(data.calificacion || defaultLocalBusinessProfile.rating),
            logo: data.logo_url || undefined,
            banner: data.banner_url || undefined,
            phone: data.telefono || undefined,
            address: data.direccion || undefined,
            schedule: data.horario || undefined
          });
          applyLocalProfile(nextLocal, true);
        }
      } catch (error) {
        console.warn("Local cargado desde datos locales:", error);
      }
    }

    void loadRemoteLocal();
    function handleLocalProfileChange() {
      if (!isPublicLocal) syncLocalProfile();
    }

    window.addEventListener("findme:local-profile-change", handleLocalProfileChange);
    window.addEventListener("storage", handleLocalProfileChange);
    return () => {
      window.removeEventListener("findme:local-profile-change", handleLocalProfileChange);
      window.removeEventListener("storage", handleLocalProfileChange);
    };
  }, [isPublicLocal]);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  }

  async function shareLocal() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Enlace del local copiado.");
    } catch {
      showToast("Puedes copiar el enlace desde la barra del navegador.");
    }
  }

  function updateLocalDraft(field: keyof LocalBusinessProfile, value: string) {
    setLocalDraft((current) => ({ ...current, [field]: value }));
  }

  async function saveLocalEdits(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextLocal = normalizeLocalProfile(localDraft);
    setIsSavingLocal(true);
    setLocalInfo(nextLocal);
    window.localStorage.setItem(localProfileStorageKey, JSON.stringify(nextLocal));
    window.dispatchEvent(new CustomEvent("findme:local-profile-change", { detail: nextLocal }));

    try {
      const supabase = createSupabaseBrowserClient();
      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (user) {
        const payload = {
          user_id: user.id,
          nombre: nextLocal.name,
          slug: slugifyLocalName(nextLocal.name),
          descripcion: nextLocal.description,
          categoria: nextLocal.category,
          telefono: nextLocal.phone,
          logo_url: nextLocal.logo,
          banner_url: nextLocal.banner,
          municipio: nextLocal.municipality,
          direccion: nextLocal.address,
          horario: nextLocal.schedule,
          verificado: true,
          calificacion: nextLocal.rating,
          estado: "activo"
        };

        const { data: existing } = await supabase
          .from("negocios_locales")
          .select("id")
          .eq("user_id", user.id)
          .limit(1)
          .maybeSingle();

        if (existing?.id) {
          await supabase.from("negocios_locales").update(payload).eq("id", existing.id);
        } else {
          await supabase.from("negocios_locales").insert(payload);
        }
      }

      showToast("Local actualizado.");
      setIsEditingLocal(false);
    } catch (error) {
      console.warn("Local guardado solo en este navegador:", error);
      showToast("Local guardado localmente.");
      setIsEditingLocal(false);
    } finally {
      setIsSavingLocal(false);
    }
  }

  return (
    <div className="local-profile-page">
      <section className="local-profile-hero" style={{ "--local-banner": `url(${localInfo.banner})` } as CSSProperties}>
        <div className="local-profile-content">
          <div className="local-identity">
            <img className="local-logo" src={localInfo.logo} alt={localInfo.name} />
            <div>
              <span className="local-kicker"><Store size={16} /> {localInfo.category} <CircleCheck size={15} /></span>
              <h1>{localInfo.name}</h1>
              <p>{localInfo.description}</p>
              <span className="local-plan-pill"><Star size={14} /> Perfil Pro activo</span>
            </div>
          </div>
          <div className="local-actions">
            {canEditLocal ? (
              <button className="local-action primary" type="button" onClick={() => {
                setLocalDraft(localInfo);
                setIsEditingLocal(true);
              }}><Settings size={17} /> Personalizar</button>
            ) : (
              <button className={`local-action ${saved ? "primary" : ""}`} type="button" onClick={() => {
                setSaved((current) => !current);
                showToast("Local guardado en tu lista.");
              }}><Bookmark size={17} /> Guardar</button>
            )}
            <button className="local-action" type="button" onClick={shareLocal}><Share2 size={17} /> Compartir</button>
            {canEditLocal ? (
              <Link className="local-action" href="/configuracion"><Settings size={17} /> Config avanzada</Link>
            ) : (
              <Link className="local-action primary" href="/chat"><MessageCircle size={17} /> Mensaje</Link>
            )}
          </div>
        </div>
      </section>

      {canEditLocal && isEditingLocal ? (
        <form className="local-card local-card-pad local-edit-panel" onSubmit={saveLocalEdits}>
          <div className="local-edit-head">
            <div>
              <span className="eyebrow"><Settings size={16} /> Modo vendedor</span>
              <h2>Personalizar local</h2>
              <p className="section-copy">Actualiza la informacion publica que ven tus clientes en la tienda.</p>
            </div>
            <button type="button" onClick={() => setIsEditingLocal(false)} aria-label="Cerrar editor">
              <X size={18} />
            </button>
          </div>
          <div className="local-edit-grid">
            <label>
              <span>Nombre del local</span>
              <input value={localDraft.name} onChange={(event) => updateLocalDraft("name", event.target.value)} />
            </label>
            <label>
              <span>Categoria</span>
              <input value={localDraft.category} onChange={(event) => updateLocalDraft("category", event.target.value)} />
            </label>
            <label className="span-full">
              <span>Descripcion</span>
              <textarea value={localDraft.description} onChange={(event) => updateLocalDraft("description", event.target.value)} />
            </label>
            <label>
              <span>Municipio</span>
              <input value={localDraft.municipality} onChange={(event) => updateLocalDraft("municipality", event.target.value)} />
            </label>
            <label>
              <span>Telefono</span>
              <input value={localDraft.phone} onChange={(event) => updateLocalDraft("phone", event.target.value)} />
            </label>
            <label className="span-full">
              <span>Direccion</span>
              <input value={localDraft.address} onChange={(event) => updateLocalDraft("address", event.target.value)} />
            </label>
            <label>
              <span>Logo URL</span>
              <input value={localDraft.logo} onChange={(event) => updateLocalDraft("logo", event.target.value)} />
            </label>
            <label>
              <span>Banner URL</span>
              <input value={localDraft.banner} onChange={(event) => updateLocalDraft("banner", event.target.value)} />
            </label>
            <label className="span-full">
              <span>Horario</span>
              <input value={localDraft.schedule} onChange={(event) => updateLocalDraft("schedule", event.target.value)} />
            </label>
          </div>
          <div className="modal-actions">
            <button className="secondary-light-action" type="button" onClick={() => setIsEditingLocal(false)}>Cancelar</button>
            <button className="primary-action" type="submit" disabled={isSavingLocal}><Save size={18} /> {isSavingLocal ? "Guardando..." : "Guardar local"}</button>
          </div>
        </form>
      ) : null}

      <section className="local-stats">
        <article><Store size={20} /><strong>{localProducts.length}</strong><span>Productos activos</span></article>
        <article><Star size={20} /><strong>{localInfo.rating.toFixed(1)}</strong><span>Calificacion</span></article>
        <article><MapPin size={20} /><strong>1</strong><span>Sucursal</span></article>
        <article><ShieldCheck size={20} /><strong>Verificado</strong><span>Confianza FindMe</span></article>
      </section>

      <nav className="local-tabs" aria-label="Secciones del local">
        {[
          ["catalogo", "Catalogo"],
          ["informacion", "Informacion"],
          ["ubicacion", "Ubicacion"],
          ["resenas", "Resenas"]
        ].map(([id, label]) => (
          <button className={`tab-btn ${activeTab === id ? "active" : ""}`} type="button" key={id} onClick={() => setActiveTab(id as LocalTab)}>
            {label}
          </button>
        ))}
      </nav>

      {activeTab === "catalogo" ? (
        <section className="local-section-grid">
          <div className="local-card local-card-pad">
            <h2>Catalogo del local</h2>
            <p className="section-copy">Filtra productos antes de escribirle al negocio.</p>
            <div className="catalog-toolbar">
              <label><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar dentro del local..." /></label>
              <select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select>
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="recent">Recientes</option>
                <option value="price_asc">Menor precio</option>
                <option value="price_desc">Mayor precio</option>
              </select>
            </div>
            <div className="local-products-grid">
              {visibleProducts.map((product) => (
                <article className="local-product" key={product.id}>
                  <img src={product.image} alt={product.title} />
                  <div>
                    <span className="local-badge"><CircleCheck size={13} /> {product.state}</span>
                    <h3>{product.title}</h3>
                    <div className="product-meta-row">
                      <strong>${product.price.toLocaleString("es-MX")}</strong>
                      <span>{product.condition}</span>
                    </div>
                    <div className="local-product-actions">
                      <Link className="mini-btn primary" href={`/productos/${product.id}`}>Ver producto</Link>
                      <Link className="mini-btn" href="/chat"><MessageCircle size={15} /></Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
          <aside className="local-card local-card-pad">
            <h2>Alerta IA</h2>
            <p className="section-copy">Guarda una busqueda para este local y te avisamos si aparece algo similar.</p>
            <button className="primary-action full" type="button" onClick={() => showToast("Alerta IA guardada.")}><Bell size={18} /> Guardar alerta</button>
          </aside>
        </section>
      ) : null}

      {activeTab === "informacion" ? (
        <section className="local-card local-card-pad">
          <h2>Informacion del negocio</h2>
          <div className="info-list">
            <article><Store size={18} /><div><strong>Categoria</strong><span>{localInfo.category}</span></div></article>
            <article><MapPin size={18} /><div><strong>Zona</strong><span>{localInfo.municipality}</span></div></article>
            <article><Clock size={18} /><div><strong>Horario</strong><span>{localInfo.schedule}</span></div></article>
            <article><MessageCircle size={18} /><div><strong>Contacto</strong><span>{localInfo.phone} · {localInfo.email}</span></div></article>
          </div>
        </section>
      ) : null}

      {activeTab === "ubicacion" ? (
        <section className="local-section-grid">
          <div className="local-map-card" ref={mapRef}>
            <div className="map-grid-bg" />
            <span className="map-marker active" style={{ left: "52%", top: "46%" }}><Store size={16} /> {localInfo.name}</span>
            <span className="map-marker shield" style={{ left: "64%", top: "58%" }}><ShieldCheck size={16} /> Punto seguro</span>
          </div>
          <aside className="local-card local-card-pad">
            <h2>Sucursal principal</h2>
            <p className="section-copy">{localInfo.address}</p>
            <div className="safe-list">
              <span><ShieldCheck size={16} /> Punto seguro sugerido cerca del local</span>
              <span><Clock size={16} /> {localInfo.schedule}</span>
              <span><MapPin size={16} /> {localInfo.municipality}</span>
            </div>
          </aside>
        </section>
      ) : null}

      {activeTab === "resenas" ? (
        <section className="local-card local-card-pad">
          <h2>Resenas destacadas</h2>
          <div className="review-list">
            {reviews.map((review) => (
              <article className="review-card" key={review.name}>
                <div className="review-head"><strong>{review.name}</strong><span>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span></div>
                <p>{review.text}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}
      {toast ? <div className="floating-toast">{toast}</div> : null}
    </div>
  );
}
