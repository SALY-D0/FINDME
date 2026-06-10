"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useMemo, useState } from "react";
import { Bell, Eye, Heart, MessageCircle, Sparkles, Store, Trash2 } from "lucide-react";
import { fallbackProducts } from "@/lib/catalog-data";

type FavoriteView = "productos" | "locales" | "alertas";

type SavedAlert = {
  title: string;
  zone: string;
};

const savedStores = [
  {
    id: "tlapaleria-central",
    title: "Tlapaleria Central Lopez",
    zone: "Ciudad Lopez Mateos",
    image: "https://images.unsplash.com/photo-1586864387967-d02ef85d93e8?w=700",
    href: "/local"
  },
  {
    id: "techzone",
    title: "TechZone Izcalli",
    zone: "Cuautitlan Izcalli",
    image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=700",
    href: "/local?slug=techzone-izcalli"
  }
];

export function FavoritesPage() {
  const [activeView, setActiveView] = useState<FavoriteView>("productos");
  const [query, setQuery] = useState("");
  const [alertTitle, setAlertTitle] = useState("");
  const [alertZone, setAlertZone] = useState("Ciudad Lopez Mateos");
  const [alerts, setAlerts] = useState<SavedAlert[]>([
    { title: "Bicicleta rodada 29", zone: "Ciudad Lopez Mateos" }
  ]);
  const [toast, setToast] = useState("");

  const visibleItems = useMemo(() => {
    const normalizedQuery = query.toLowerCase().trim();

    if (activeView === "alertas") {
      return alerts
        .map((alert, index) => ({
          id: `alert-${index}`,
          title: alert.title,
          subtitle: alert.zone,
          image: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=700",
          href: "#",
          price: 0
        }))
        .filter((item) => item.title.toLowerCase().includes(normalizedQuery));
    }

    if (activeView === "locales") {
      return savedStores
        .map((store) => ({
          id: store.id,
          title: store.title,
          subtitle: store.zone,
          image: store.image,
          href: store.href,
          price: 0
        }))
        .filter((item) => item.title.toLowerCase().includes(normalizedQuery));
    }

    return fallbackProducts
      .slice(0, 3)
      .map((product) => ({
        id: product.id,
        title: product.title,
        subtitle: product.seller,
        image: product.image,
        href: `/productos/${product.id}`,
        price: product.price
      }))
      .filter((item) => item.title.toLowerCase().includes(normalizedQuery));
  }, [activeView, alerts, query]);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  }

  function saveAlert() {
    const title = alertTitle.trim();
    if (!title) {
      showToast("Escribe que producto quieres encontrar.");
      return;
    }

    setAlerts((current) => [{ title, zone: alertZone }, ...current]);
    setAlertTitle("");
    setActiveView("alertas");
    showToast("Alerta IA guardada.");
  }

  return (
    <div className="buyer-saved-page">
      <section className="buyer-saved-hero">
        <div>
          <span className="eyebrow"><Heart size={16} /> Comprador</span>
          <h1>Favoritos y guardados</h1>
          <p>Ten a la mano productos, locales y busquedas importantes. Si algo no aparece todavia, crea una alerta IA.</p>
        </div>
        <button className="primary-action" type="button" onClick={() => setActiveView("alertas")}><Bell size={18} /> Nueva alerta</button>
      </section>

      <div className="buyer-tabs">
        {[
          ["productos", "Productos"],
          ["locales", "Locales"],
          ["alertas", "Alertas IA"]
        ].map(([id, label]) => (
          <button className={`buyer-tab ${activeView === id ? "active" : ""}`} key={id} type="button" onClick={() => setActiveView(id as FavoriteView)}>
            {label}
          </button>
        ))}
      </div>

      <section className="buyer-saved-grid">
        <div className="saved-panel">
          <label className="saved-search">
            <Heart size={16} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar en favoritos y guardados" />
          </label>
          <div className="saved-list">
            {visibleItems.length ? visibleItems.map((item) => (
              <article className="saved-card" key={item.id}>
                <img src={item.image} alt={item.title} />
                <div>
                  <h3>{item.title}</h3>
                  <strong>{item.price ? `$${item.price.toLocaleString("es-MX")}` : item.subtitle}</strong>
                  <div className="small-actions">
                    {item.href === "#" ? (
                      <button type="button" onClick={() => showToast("Alerta lista para monitoreo IA.")} aria-label="Ver alerta"><Eye size={16} /></button>
                    ) : (
                      <Link href={item.href} aria-label="Ver detalle"><Eye size={16} /></Link>
                    )}
                    <button type="button" onClick={() => showToast("Enviado a mensajes.")} aria-label="Enviar mensaje"><MessageCircle size={16} /></button>
                    <button type="button" onClick={() => showToast("Elemento eliminado de guardados.")} aria-label="Eliminar"><Trash2 size={16} /></button>
                  </div>
                </div>
              </article>
            )) : <p className="muted-copy">No hay elementos en esta vista.</p>}
          </div>
        </div>

        <aside className="saved-panel alert-panel">
          <span className="eyebrow"><Sparkles size={16} /> IA</span>
          <h2>Alerta IA</h2>
          <p>Dile a FindMe! que producto buscas. Guardamos la busqueda y te avisamos cuando aparezca.</p>
          <div className="alert-form">
            <input value={alertTitle} onChange={(event) => setAlertTitle(event.target.value)} placeholder="Ej. taladro 20V, laptop Lenovo..." />
            <select value={alertZone} onChange={(event) => setAlertZone(event.target.value)}>
              <option>Ciudad Lopez Mateos</option>
              <option>Cuautitlan Izcalli</option>
            </select>
            <button className="primary-action full" type="button" onClick={saveAlert}><Bell size={18} /> Guardar alerta</button>
          </div>
          <div className="saved-store-note">
            <Store size={18} />
            <span>Tambien puedes guardar locales completos y volver a su catalogo desde esta pagina.</span>
          </div>
        </aside>
      </section>
      {toast ? <div className="floating-toast">{toast}</div> : null}
    </div>
  );
}
