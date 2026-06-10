"use client";

import { FormEvent, useEffect, useState } from "react";
import { Bot, Send, Sparkles, X } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { fallbackProducts, fetchCatalogProducts } from "@/lib/catalog-data";
import type { ProductSummary } from "@/components/catalog/types";

type FindBotMessage = {
  from: "user" | "bot";
  text: string;
};

export function FindBotWidget() {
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

  async function askFindBot(event?: FormEvent<HTMLFormElement>, suggestion?: string) {
    event?.preventDefault();
    const cleanQuery = (suggestion || query).trim();
    if (!cleanQuery) return;

    setIsOpen(true);
    setLoading(true);
    setQuery("");
    window.dispatchEvent(new CustomEvent("findme:catalog-search", { detail: { query: cleanQuery } }));
    setMessages((current) => [...current, { from: "user", text: cleanQuery }]);

    try {
      const response = await fetch("/api/ai/map-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: cleanQuery,
          products: products.map((product) => ({
            title: product.title,
            category: product.category,
            seller: product.seller,
            distance: product.distance,
            municipality: product.municipality,
            price: product.price
          }))
        })
      });

      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "FindBot no respondio.");
      setMessages((current) => [...current, { from: "bot", text: payload.reply }]);
    } catch (error) {
      setMessages((current) => [...current, {
        from: "bot",
        text: error instanceof Error ? error.message : "No pude consultar FindBot, pero aplique tu busqueda al catalogo."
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
              <p className={`bot-message ${message.from}`} key={`${message.from}-${index}`}>{message.text}</p>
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
