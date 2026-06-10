"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Box, ChevronLeft, ChevronRight, Compass, MapPin, MessageCircle, Plus, Search, ShieldHalf, Sparkles, Store, X } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { normalizeAccountRole, type AccountRole } from "@/lib/roles";
import { ProductCard } from "@/components/catalog/product-card";
import { ProductMap } from "@/components/maps/product-map";
import type { CatalogFilter, ProductSummary } from "@/components/catalog/types";
import { fallbackProducts, fetchCatalogProducts, filterCatalogProducts } from "@/lib/catalog-data";

const buyerSlides = [
  {
    eyebrow: "Mapa hiperlocal",
    title: "Encuentra productos cerca de ti",
    description: "Explora publicaciones disponibles en Ciudad Lopez Mateos y Cuautitlan Izcalli con mapa, filtros y puntos seguros.",
    image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1600",
    href: "/explorar-cerca",
    cta: "Explorar mapa"
  },
  {
    eyebrow: "Compra con confianza",
    title: "Elige puntos seguros para entregas",
    description: "Ubica zonas recomendadas y acuerda entregas locales desde el chat comprador-vendedor.",
    image: "https://images.unsplash.com/photo-1524661135-423995f22d0b?w=1600",
    href: "/puntos-seguros",
    cta: "Ver puntos seguros"
  },
  {
    eyebrow: "Busqueda avanzada",
    title: "Filtra por precio, categoria y zona",
    description: "Compara productos cercanos, negocios locales y condiciones antes de contactar al vendedor.",
    image: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1600",
    href: "/busqueda-avanzada",
    cta: "Buscar productos"
  }
];

export function HomeCatalog() {
  const [products, setProducts] = useState<ProductSummary[]>(fallbackProducts);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<CatalogFilter>("all");
  const [role, setRole] = useState<AccountRole>("buyer");
  const [activeSlide, setActiveSlide] = useState(0);
  const [showNearbyMap, setShowNearbyMap] = useState(false);
  const [focusedMapProductIds, setFocusedMapProductIds] = useState<string[] | null>(null);

  useEffect(() => {
    function syncRole() {
      setRole(normalizeAccountRole(window.localStorage.getItem("accountType")));
    }

    function syncSearch(event: Event) {
      const customEvent = event as CustomEvent<{ query: string }>;
      setQuery(customEvent.detail?.query || "");
    }

    function openMapFromBot(event: Event) {
      const detail = (event as CustomEvent<{ productIds?: string[]; productId?: string }>).detail || {};
      const productIds = detail.productIds?.length ? detail.productIds : detail.productId ? [detail.productId] : [];
      setFocusedMapProductIds(productIds.length ? productIds : null);
      setShowNearbyMap(true);
      window.requestAnimationFrame(() => {
        document.getElementById("home-nearby-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    const frame = window.requestAnimationFrame(syncRole);
    window.addEventListener("findme:role-change", syncRole);
    window.addEventListener("storage", syncRole);
    window.addEventListener("findme:catalog-search", syncSearch);
    window.addEventListener("findme:open-nearby-map", openMapFromBot);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("findme:role-change", syncRole);
      window.removeEventListener("storage", syncRole);
      window.removeEventListener("findme:catalog-search", syncSearch);
      window.removeEventListener("findme:open-nearby-map", openMapFromBot);
    };
  }, []);

  useEffect(() => {
    async function loadProducts() {
      setLoading(true);
      try {
        const supabase = createSupabaseBrowserClient();
        setProducts(await fetchCatalogProducts(supabase, 24));
      } catch (error) {
        console.warn("No se pudo cargar catalogo desde Supabase. Usando demo:", error);
        setProducts(fallbackProducts);
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    return filterCatalogProducts(products, query, {
      maxPrice: activeFilter === "budget" ? 5000 : undefined,
      condition: activeFilter === "new" ? "Nuevo" : undefined,
      onlyBusiness: activeFilter === "business"
    }).filter((product) => {
      if (activeFilter === "used") return product.condition !== "Nuevo";
      return true;
    });
  }, [activeFilter, products, query]);
  const nearbyMapProducts = useMemo(() => {
    if (!focusedMapProductIds?.length) return filteredProducts;
    const focused = products.filter((product) => focusedMapProductIds.includes(product.id));
    return focused.length ? focused : filteredProducts;
  }, [filteredProducts, focusedMapProductIds, products]);

  const totalValue = products.reduce((sum, product) => sum + product.price, 0);
  const slide = buyerSlides[activeSlide];

  function openNearbyPanel() {
    setShowNearbyMap(true);
    setActiveFilter("all");
    window.requestAnimationFrame(() => {
      document.getElementById("home-nearby-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  return (
    <div className="index-layout">
      {role === "seller" ? (
        <section className="market-hero">
          <div>
            <span className="eyebrow"><Store size={16} /> Plataforma de crecimiento local</span>
            <h1>Administra tu negocio local en FindMe!</h1>
            <p>Tu vista de vendedor prioriza publicaciones, metricas y herramientas de automatizacion con IA.</p>
            <div className="hero-actions">
              <Link className="primary-action" href="/vendedor/publicar-producto"><Plus size={18} /> Publicar producto</Link>
              <Link className="secondary-action" href="/vendedor/autopublicador-ia"><Sparkles size={18} /> Auto Publicador IA</Link>
            </div>
          </div>
        </section>
      ) : (
        <section className="buyer-slider">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={slide.image} alt={slide.title} />
          <div className="buyer-slider-overlay" />
          <div className="buyer-slider-content">
            <span className="eyebrow"><Compass size={16} /> {slide.eyebrow}</span>
            <h1>{slide.title}</h1>
            <p>{slide.description}</p>
            <div className="hero-actions">
              {slide.href === "/explorar-cerca" ? (
                <button className="primary-action" type="button" onClick={openNearbyPanel}>{slide.cta}</button>
              ) : (
                <Link className="primary-action" href={slide.href}>{slide.cta}</Link>
              )}
              <Link className="secondary-action" href="/chat"><MessageCircle size={18} /> Abrir chat</Link>
            </div>
          </div>
          <div className="slider-controls" aria-label="Controles del slider">
            <button type="button" aria-label="Slide anterior" onClick={() => setActiveSlide((current) => (current + buyerSlides.length - 1) % buyerSlides.length)}>
              <ChevronLeft size={18} />
            </button>
            <div>
              {buyerSlides.map((item, index) => (
                <button
                  className={index === activeSlide ? "active" : ""}
                  key={item.title}
                  type="button"
                  aria-label={`Ver ${item.title}`}
                  onClick={() => setActiveSlide(index)}
                />
              ))}
            </div>
            <button type="button" aria-label="Slide siguiente" onClick={() => setActiveSlide((current) => (current + 1) % buyerSlides.length)}>
              <ChevronRight size={18} />
            </button>
          </div>
        </section>
      )}

      <div className="catalog-shell">
        <main className="catalog-main">
          <div className="catalog-toolbar">
            <div>
              <h2>{role === "seller" ? "Catalogo publicado" : "Productos destacados"}</h2>
              <p>{loading ? "Cargando productos..." : `${filteredProducts.length} resultado(s) disponibles`}</p>
            </div>
            <label className="local-search">
              <Search size={17} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filtrar catalogo..." />
            </label>
          </div>

          <div className="filters">
            {[
              ["all", "Todos"],
              ["budget", "Menos de $5000"],
              ["new", "Nuevos"],
              ["used", "Usados"],
              ["business", "Negocios locales"]
            ].map(([value, label]) => (
              <button
                className={`chip ${activeFilter === value ? "active" : ""}`}
                key={value}
                type="button"
                onClick={() => setActiveFilter(value as CatalogFilter)}
              >
                {label}
              </button>
            ))}
          </div>

          <section className="content-grid" aria-label="Catalogo de productos">
            {loading ? <div className="empty-state">Cargando catalogo local...</div> : null}
            {!loading && filteredProducts.length === 0 ? <div className="empty-state">No se encontraron productos.</div> : null}
            {!loading ? filteredProducts.map((product) => <ProductCard product={product} key={product.id} />) : null}
          </section>
        </main>

        <aside className={`home-right-panel ${showNearbyMap ? "show-nearby" : ""}`} id="home-nearby-panel">
          {role === "seller" ? (
            <section className="seller-summary">
              <h3>Resumen de vendedor</h3>
              <div className="mini-metrics">
                <span><strong>{products.length}</strong> Productos activos</span>
                <span><strong>${totalValue.toLocaleString("es-MX")}</strong> Valor publicado</span>
                <span><strong>{Math.max(12, products.length * 4)}</strong> Leads simulados</span>
              </div>
              <Link className="panel-action" href="/vendedor/dashboard"><Box size={17} /> Ver dashboard</Link>
            </section>
          ) : (
            <>
              <section className={`buyer-discovery ${showNearbyMap ? "map-only" : ""}`}>
                {showNearbyMap ? (
                  <>
                    <button
                      className="map-hide-btn"
                      type="button"
                      onClick={() => {
                        setFocusedMapProductIds(null);
                        setShowNearbyMap(false);
                      }}
                    >
                      <X size={16} /> Ocultar mapa
                    </button>
                    <ProductMap products={nearbyMapProducts} compact title="Productos cercanos" />
                  </>
                ) : (
                  <>
                    <button className="map-toggle-btn" type="button" onClick={() => {
                      setFocusedMapProductIds(null);
                      setShowNearbyMap(true);
                    }}>
                      <MapPin size={17} /> Mostrar mapa cercano
                    </button>
                    <h3>Explora cerca de ti</h3>
                    <div className="discovery-list">
                      <Link href="/explorar-cerca"><Compass size={17} /> Negocios cercanos</Link>
                      <Link href="/puntos-seguros"><ShieldHalf size={17} /> Puntos seguros</Link>
                      <Link href="/chat"><MessageCircle size={17} /> Mensajes</Link>
                      <span><MapPin size={17} /> Ciudad Lopez Mateos</span>
                    </div>
                  </>
                )}
              </section>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
