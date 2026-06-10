"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bot, MapPin, Send, Sparkles, X } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { fallbackProducts, fetchCatalogProducts } from "@/lib/catalog-data";
import type { ProductSummary } from "@/components/catalog/types";
import { getProductSearchMatches, type ProductSearchCandidate } from "@/lib/product-matching";

type FindBotMessage = {
  from: "user" | "bot";
  text: string;
  products?: ProductSummary[];
};

export function FindBotWidget() {
  const pathname = usePathname();
  const router = useRouter();
  const [products, setProducts] = useState<ProductSummary[]>(fallbackProducts);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<FindBotMessage[]>([
    {
      from: "bot",
      text: "Hola, soy FindBot. Dime que producto buscas y te ayudo a ubicar opciones cercanas."
    }
  ]);

  useEffect(() => {
    async function loadProducts() {
      try {
        const supabase = createSupabaseBrowserClient();
        setProducts(await fetchCatalogProducts(supabase, 24));
      } catch {
        setProducts(fallbackProducts);
      }
    }

    loadProducts();
  }, []);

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

  function focusProductsOnMap(productIds: string[], searchQuery?: string) {
    const detail = { productIds, productId: productIds[0], query: searchQuery };
    window.localStorage.setItem("findmePendingMapFocus", JSON.stringify(detail));
    window.dispatchEvent(new CustomEvent("findme:open-nearby-map", { detail }));
    window.dispatchEvent(new CustomEvent("findme:map-focus", { detail }));

    if (pathname !== "/" && !pathname.startsWith("/explorar-cerca") && !pathname.startsWith("/busqueda-avanzada")) {
      router.push("/explorar-cerca");
    }
  }

  async function askFindBot(event?: FormEvent<HTMLFormElement>, suggestion?: string) {
    event?.preventDefault();
    const cleanQuery = (suggestion || query).trim();
    if (!cleanQuery) return;

    setIsOpen(true);
    setLoading(true);
    setQuery("");
    setMessages((current) => [...current, { from: "user", text: cleanQuery }]);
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

      if (matchedProducts.length) {
        focusProductsOnMap(matchedProducts.map((product) => product.id), cleanQuery);
      }

      setMessages((current) => [...current, { from: "bot", text: payload.reply, products: matchedProducts }]);
    } catch (error) {
      setMessages((current) => [...current, {
        from: "bot",
        text: error instanceof Error ? error.message : "No pude consultar FindBot, pero aplique tu busqueda al catalogo.",
        products: localMatches
      }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className={`floating-findbot ${isOpen ? "open" : ""}`} aria-label="FindBot asistente de catalogo">
      {isOpen ? (
        <div className="floating-findbot-panel" role="dialog" aria-label="Chat FindBot">
          <header className="floating-findbot-head">
            <span className="floating-findbot-icon"><Bot size={23} /></span>
            <span>
              <strong>FindBot</strong>
              <small>Asistente IA en linea</small>
            </span>
            <button type="button" onClick={() => setIsOpen(false)} aria-label="Minimizar FindBot">
              <X size={18} />
            </button>
          </header>

          <div className="floating-findbot-feed">
            {messages.map((message, index) => (
              <div className={`bot-message-wrap ${message.from}`} key={`${message.from}-${index}`}>
                <p className={`bot-message ${message.from}`}>{message.text}</p>
                {message.products?.length ? (
                  <div className="findbot-product-results">
                    {message.products.map((product) => (
                      <article className="findbot-product-card" key={product.id}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={product.image} alt={product.title} />
                        <div>
                          <strong>{product.title}</strong>
                          <span>{product.seller}</span>
                          <b>${product.price.toLocaleString("es-MX")} · {product.distance} km</b>
                          <div className="findbot-product-actions">
                            <Link href={`/productos/${product.id}`}>Ver producto</Link>
                            <button type="button" onClick={() => focusProductsOnMap([product.id], product.title)}>
                              <MapPin size={14} /> Mapa
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
            {loading ? <p className="bot-message bot">Pensando con IA...</p> : null}
          </div>

          <div className="floating-findbot-suggestions">
            {["Silla gamer barata", "Taladro cerca", "Audifonos nuevos"].map((item) => (
              <button key={item} type="button" onClick={() => askFindBot(undefined, item)} disabled={loading}>
                {item}
              </button>
            ))}
          </div>

          <form className="floating-findbot-form" onSubmit={askFindBot}>
            <Sparkles size={17} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ej. Busco una silla gamer barata..." />
            <button type="submit" aria-label="Preguntar a FindBot" disabled={loading}>
              <Send size={18} />
            </button>
          </form>
        </div>
      ) : (
        <button className="floating-findbot-bubble" type="button" onClick={() => setIsOpen(true)} aria-label="Abrir FindBot">
          <Bot size={27} />
          <span>FindBot</span>
        </button>
      )}
    </section>
  );
}
