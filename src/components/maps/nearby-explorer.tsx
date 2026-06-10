"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Bot, ChevronDown, ChevronUp, Eye, EyeOff, MapPin, PackageSearch, PanelRightClose, PanelRightOpen, Search, Send, Store } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { fallbackProducts, fetchCatalogProducts, filterCatalogProducts } from "@/lib/catalog-data";
import { ProductMap } from "@/components/maps/product-map";
import type { ProductSummary } from "@/components/catalog/types";
import { getProductSearchMatches, type ProductSearchCandidate } from "@/lib/product-matching";

const categories = ["Todas", "Herramientas", "Tecnologia", "Hogar", "Belleza", "Automotriz", "Mascotas", "Comida", "Papeleria"];

type BotMessage = {
  from: "user" | "bot";
  text: string;
  products?: ProductSummary[];
};

type NearbyView = "locales" | "productos";

export function NearbyExplorer() {
  const [products, setProducts] = useState<ProductSummary[]>(fallbackProducts);
  const [loading, setLoading] = useState(false);
  const [activeCategory, setActiveCategory] = useState("Todas");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(6);
  const [botQuery, setBotQuery] = useState("");
  const [botLoading, setBotLoading] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string | undefined>();
  const [isFindBotVisible, setIsFindBotVisible] = useState(true);
  const [isLocalListVisible, setIsLocalListVisible] = useState(true);
  const [activeView, setActiveView] = useState<NearbyView>("locales");
  const [messages, setMessages] = useState<BotMessage[]>([
    { from: "bot", text: "¡Hola! Soy FindBot Radar. Escribeme algo como: “Quiero una tlapaleria cerca de aqui” y marcare los locales recomendados en el mapa." }
  ]);

  useEffect(() => {
    async function loadProducts() {
      setLoading(true);
      try {
        const supabase = createSupabaseBrowserClient();
        setProducts(await fetchCatalogProducts(supabase, 48));
      } catch (error) {
        console.warn("No se pudo cargar productos para mapa:", error);
        setProducts(fallbackProducts);
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  const filteredProducts = useMemo(() => filterCatalogProducts(products, query, {
    category: activeCategory
  }), [activeCategory, products, query]);
  const mapProducts = useMemo(
    () => activeView === "locales" ? filteredProducts.filter((product) => product.isBusiness) : filteredProducts,
    [activeView, filteredProducts]
  );
  const selectedProduct = mapProducts.find((product) => product.id === selectedProductId);

  function serializeProduct(product: ProductSummary): ProductSearchCandidate {
    return {
      id: product.id,
      title: product.title,
      description: product.description,
      category: product.category,
      condition: product.condition,
      image: product.image,
      seller: product.seller,
      distance: product.distance,
      municipality: product.municipality,
      price: product.price,
      latitude: product.latitude,
      longitude: product.longitude,
      isBusiness: product.isBusiness,
      localHref: product.localHref
    };
  }

  function focusProducts(productIds: string[], searchQuery?: string) {
    if (!productIds.length) return;
    setActiveView("productos");
    setSelectedProductId(productIds[0]);
    if (searchQuery) setQuery(searchQuery);
    const detail = { productIds, productId: productIds[0], query: searchQuery };
    window.localStorage.setItem("findmePendingMapFocus", JSON.stringify(detail));
    window.dispatchEvent(new CustomEvent("findme:map-focus", { detail }));
  }

  useEffect(() => {
    setVisibleCount(6);
  }, [activeCategory, query]);

  useEffect(() => {
    function handleMapFocus(event: Event) {
      const detail = (event as CustomEvent<{ productId?: string; productIds?: string[]; query?: string }>).detail || {};
      const productIds = detail.productIds?.length ? detail.productIds : detail.productId ? [detail.productId] : [];
      focusProducts(productIds, detail.query);
    }

    function readPendingFocus() {
      try {
        const pending = JSON.parse(window.localStorage.getItem("findmePendingMapFocus") || "null") as { productId?: string; productIds?: string[]; query?: string } | null;
        if (!pending) return;
        const productIds = pending.productIds?.length ? pending.productIds : pending.productId ? [pending.productId] : [];
        if (!productIds.length) return;
        focusProducts(productIds, pending.query);
      } catch {
        window.localStorage.removeItem("findmePendingMapFocus");
      }
    }

    const frame = window.requestAnimationFrame(readPendingFocus);
    window.addEventListener("findme:map-focus", handleMapFocus);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("findme:map-focus", handleMapFocus);
    };
  }, []);

  async function askFindBot(event?: FormEvent<HTMLFormElement>, suggestion?: string) {
    event?.preventDefault();
    const cleanQuery = (suggestion || botQuery).trim();
    if (!cleanQuery) return;

    setBotLoading(true);
    setMessages((current) => [...current, { from: "user", text: cleanQuery }]);
    setBotQuery("");
    setQuery(cleanQuery);
    setActiveView("productos");
    const localMatches = getProductSearchMatches(cleanQuery, products, 4);

    try {
      const response = await fetch("/api/ai/map-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: cleanQuery,
          products: products.map(serializeProduct)
        })
      });

      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "FindBot no respondio.");
      const matchedIds = ((payload.matches || []) as ProductSearchCandidate[]).map((product) => product.id);
      const matchedProducts = matchedIds.length
        ? products.filter((product) => matchedIds.includes(product.id))
        : localMatches;

      focusProducts(matchedProducts.map((product) => product.id), cleanQuery);
      setMessages((current) => [...current, { from: "bot", text: payload.reply, products: matchedProducts }]);
    } catch (error) {
      focusProducts(localMatches.map((product) => product.id), cleanQuery);
      setMessages((current) => [...current, {
        from: "bot",
        text: error instanceof Error ? error.message : "No pude consultar IA, pero ya aplique tu busqueda al mapa.",
        products: localMatches
      }]);
    } finally {
      setBotLoading(false);
    }
  }

  return (
    <section className={`nearby-radar-page ${isFindBotVisible ? "" : "findbot-hidden"} ${isLocalListVisible ? "" : "local-list-hidden"}`}>
      <div className="nearby-radar-actions" aria-label="Controles de vista">
        <button type="button" onClick={() => setIsLocalListVisible((current) => !current)}>
          {isLocalListVisible ? <EyeOff size={17} /> : <Eye size={17} />}
          {isLocalListVisible ? "Ocultar lista" : "Mostrar lista"}
        </button>
        <button type="button" onClick={() => setIsFindBotVisible((current) => !current)}>
          {isFindBotVisible ? <PanelRightClose size={17} /> : <PanelRightOpen size={17} />}
          {isFindBotVisible ? "Ocultar FindBot" : "Mostrar FindBot"}
        </button>
      </div>

      <div className="nearby-radar-layout">
        <div className="nearby-map-stage">
          <ProductMap products={mapProducts} selectedProductId={selectedProductId} onSelectProduct={setSelectedProductId} title={activeView === "locales" ? "Locales cerca de ti" : "Productos cerca de ti"} />

          <aside className="nearby-local-overlay" aria-label="Locales cerca de ti">
            <header>
              <div>
                <h1>{activeView === "locales" ? <Store size={22} /> : <PackageSearch size={22} />} {activeView === "locales" ? "Locales cerca de ti" : "Productos cerca de ti"}</h1>
                <p>{loading ? "Cargando mapa..." : activeView === "locales" ? "Mostrando negocios activos registrados en FindMe." : "Mostrando productos disponibles cerca de tu zona."}</p>
              </div>
              <button type="button" aria-label={isLocalListVisible ? "Contraer lista" : "Expandir lista"} onClick={() => setIsLocalListVisible((current) => !current)}>
                {isLocalListVisible ? <ChevronUp size={22} /> : <ChevronDown size={22} />}
              </button>
            </header>

            <div className="nearby-view-switch" role="tablist" aria-label="Tipo de puntos">
              <button className={activeView === "locales" ? "active" : ""} type="button" onClick={() => setActiveView("locales")}>
                <Store size={15} /> Locales
              </button>
              <button className={activeView === "productos" ? "active" : ""} type="button" onClick={() => setActiveView("productos")}>
                <PackageSearch size={15} /> Productos
              </button>
            </div>

            <label className="nearby-overlay-search">
              <Search size={16} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={activeView === "locales" ? "Buscar negocio o categoria" : "Buscar producto o categoria"} />
            </label>

            <div className="nearby-local-list">
              {!loading && mapProducts.length === 0 ? <p className="muted-copy">No hay puntos con esos filtros.</p> : null}
              {mapProducts.slice(0, visibleCount).map((product) => (
                <article
                  className={product.id === selectedProductId ? "active-place" : ""}
                  key={product.id}
                  onMouseEnter={() => setSelectedProductId(product.id)}
                  onClick={() => setSelectedProductId(product.id)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={product.image} alt={activeView === "locales" ? product.seller : product.title} />
                  <div>
                    <strong>{activeView === "locales" ? product.seller : product.title}</strong>
                    <b>{activeView === "locales" ? `${product.category}${product.isBusiness ? " · Verificado" : ""}` : `$${product.price.toLocaleString("es-MX")} · ${product.condition}`}</b>
                    <small>{product.municipality || "Cerca de tu zona"} · {product.distance} km</small>
                    <Link href={activeView === "locales" && product.isBusiness ? "/local" : `/productos/${product.id}`}>
                      {activeView === "locales" ? <Store size={15} /> : <MapPin size={15} />}
                      {activeView === "locales" ? "Ver local" : "Ver producto"}
                    </Link>
                  </div>
                </article>
              ))}
              {mapProducts.length > visibleCount ? (
                <button className="show-more-btn" type="button" onClick={() => setVisibleCount((current) => current + 6)}>
                  Ver mas {activeView}
                </button>
              ) : null}
            </div>
          </aside>
        </div>

        {isFindBotVisible ? <aside className="radar-chat-panel" aria-label="FindBot Radar Local">
          <header>
            <span><Bot size={25} /></span>
            <div>
              <h2>FindBot Radar Local</h2>
              <p>Describe lo que necesitas y actualizare el mapa.</p>
            </div>
          </header>

          <div className="radar-suggestion-row">
            {["Tlapaleria cerca", "Ferreteria", "Papeleria", "Tecnologia"].map((item) => (
              <button
                className={query.toLowerCase().includes(item.toLowerCase()) || activeCategory === item ? "active" : ""}
                key={item}
                type="button"
                onClick={() => {
                  const normalizedCategory = categories.find((category) => category.toLowerCase() === item.toLowerCase());
                  if (normalizedCategory) setActiveCategory(normalizedCategory);
                  askFindBot(undefined, item);
                }}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="radar-chat-feed">
            {messages.map((message, index) => (
              <div className={`bot-message-wrap ${message.from}`} key={`${message.from}-${index}`}>
                <p className={`bot-message ${message.from}`}>{message.text}</p>
                {message.products?.length ? (
                  <div className="radar-product-results">
                    {message.products.map((product) => (
                      <article className="radar-product-card" key={product.id}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={product.image} alt={product.title} />
                        <div>
                          <strong>{product.title}</strong>
                          <span>{product.seller}</span>
                          <b>${product.price.toLocaleString("es-MX")} · {product.distance} km</b>
                          <div>
                            <Link href={`/productos/${product.id}`}>Ver producto</Link>
                            <button type="button" onClick={() => focusProducts([product.id], product.title)}>
                              <MapPin size={14} /> Ver punto
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
            {botLoading ? <p className="bot-message bot">Pensando con IA...</p> : null}
          </div>

          {selectedProduct ? (
            <Link className="radar-selected-local" href={selectedProduct.isBusiness ? "/local" : `/productos/${selectedProduct.id}`}>
              <PackageSearch size={17} />
              <span>{selectedProduct.seller}</span>
              <b>{selectedProduct.category}</b>
            </Link>
          ) : null}

          <form className="radar-chat-form" onSubmit={askFindBot}>
            <input value={botQuery} onChange={(event) => setBotQuery(event.target.value)} placeholder="Quiero..." />
            <button type="submit" aria-label="Preguntar a FindBot"><Send size={20} /></button>
          </form>
        </aside> : null}
      </div>
    </section>
  );
}
