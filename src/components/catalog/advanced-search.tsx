"use client";

import { useEffect, useMemo, useState } from "react";
import { Filter, MapPin, RotateCcw, Search, SlidersHorizontal, Store } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { fallbackProducts, fetchCatalogProducts, filterCatalogProducts } from "@/lib/catalog-data";
import { ProductCard } from "@/components/catalog/product-card";
import { ProductMap } from "@/components/maps/product-map";
import type { ProductSummary } from "@/components/catalog/types";

const defaultMaxPrice = 10000;

export function AdvancedSearch() {
  const [products, setProducts] = useState<ProductSummary[]>(fallbackProducts);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [condition, setCondition] = useState("Todas");
  const [municipality, setMunicipality] = useState("Todos");
  const [maxPrice, setMaxPrice] = useState(defaultMaxPrice);
  const [onlyBusiness, setOnlyBusiness] = useState(false);

  useEffect(() => {
    async function loadProducts() {
      setLoading(true);
      try {
        const supabase = createSupabaseBrowserClient();
        setProducts(await fetchCatalogProducts(supabase, 60));
      } catch (error) {
        console.warn("No se pudo cargar busqueda avanzada:", error);
        setProducts(fallbackProducts);
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  const categories = useMemo(() => ["Todas", ...Array.from(new Set(products.map((product) => product.category)))], [products]);
  const municipalities = useMemo(() => ["Todos", ...Array.from(new Set(products.map((product) => product.municipality)))], [products]);
  const filteredProducts = useMemo(() => filterCatalogProducts(products, query, {
    category,
    condition,
    municipality,
    maxPrice,
    onlyBusiness
  }), [category, condition, maxPrice, municipality, onlyBusiness, products, query]);

  function resetFilters() {
    setQuery("");
    setCategory("Todas");
    setCondition("Todas");
    setMunicipality("Todos");
    setMaxPrice(defaultMaxPrice);
    setOnlyBusiness(false);
  }

  return (
    <section className="advanced-search-page">
      <div className="section-heading">
        <span className="eyebrow"><SlidersHorizontal size={16} /> Comprador</span>
        <h1>Busqueda avanzada</h1>
        <p>Filtra productos por categoria, precio, condicion, municipio y negocios locales con mapa de resultados.</p>
      </div>

      <div className="advanced-layout">
        <aside className="advanced-filters">
          <h2><Filter size={18} /> Filtros</h2>
          <label>
            Buscar
            <span><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Producto, vendedor, categoria" /></span>
          </label>
          <label>
            Categoria
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              {categories.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            Condicion
            <select value={condition} onChange={(event) => setCondition(event.target.value)}>
              {["Todas", "Nuevo", "Usado", "Seminuevo", "Reacondicionado"].map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            Municipio
            <select value={municipality} onChange={(event) => setMunicipality(event.target.value)}>
              {municipalities.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            Precio maximo
            <input type="range" min="100" max="30000" step="100" value={maxPrice} onChange={(event) => setMaxPrice(Number(event.target.value))} />
            <b>${maxPrice.toLocaleString("es-MX")}</b>
          </label>
          <label className="check-filter">
            <input type="checkbox" checked={onlyBusiness} onChange={(event) => setOnlyBusiness(event.target.checked)} />
            Solo negocios locales
          </label>
          <button className="secondary-action full" type="button" onClick={resetFilters}><RotateCcw size={17} /> Limpiar filtros</button>
        </aside>

        <main className="advanced-results">
          <div className="catalog-toolbar">
            <div>
              <h2>Resultados</h2>
              <p>{loading ? "Cargando productos..." : `${filteredProducts.length} producto(s) encontrados`}</p>
            </div>
            <div className="result-badges">
              <span><MapPin size={15} /> Zona local</span>
              <span><Store size={15} /> Marketplace FindMe</span>
            </div>
          </div>

          <ProductMap products={filteredProducts} compact title="Mapa de resultados" />

          <section className="content-grid advanced-grid" aria-label="Resultados de busqueda avanzada">
            {loading ? <div className="empty-state">Cargando productos...</div> : null}
            {!loading && filteredProducts.length === 0 ? <div className="empty-state">No hay productos con esos filtros.</div> : null}
            {!loading ? filteredProducts.map((product) => <ProductCard product={product} key={product.id} />) : null}
          </section>
        </main>
      </div>
    </section>
  );
}
