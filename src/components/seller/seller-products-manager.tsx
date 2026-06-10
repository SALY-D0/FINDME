"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Box, Eye, PackagePlus, PauseCircle, RefreshCw, Rocket, Trash2 } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { ensureUserProfile } from "@/lib/auth";
import { formatCurrency, getProductImage, type ProductRow } from "@/lib/products";

export function SellerProductsManager() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function getCurrentSeller() {
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (!user) return null;
    await ensureUserProfile(supabase, user, "seller");
    return user;
  }

  async function loadProducts() {
    setLoading(true);
    const user = await getCurrentSeller();

    if (!user) {
      setProducts([]);
      setMessage("Inicia sesion como vendedor para ver tus productos publicados.");
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("productos")
      .select("*")
      .eq("vendedor_id", user.id)
      .order("creado_en", { ascending: false });

    if (error) {
      setMessage(`No se pudieron cargar tus productos: ${error.message}`);
      setProducts([]);
    } else {
      setProducts(data || []);
      setMessage("");
    }

    setLoading(false);
  }

  async function setProductStatus(productId: string, estado: string) {
    const { error } = await supabase.from("productos").update({ estado }).eq("id", productId);
    setMessage(error ? `No se pudo actualizar: ${error.message}` : "Estado actualizado.");
    await loadProducts();
  }

  async function deleteProduct(productId: string) {
    const { error } = await supabase.from("productos").delete().eq("id", productId);
    setMessage(error ? `No se pudo eliminar: ${error.message}` : "Producto eliminado.");
    await loadProducts();
  }

  const activeProducts = products.filter((product) => product.estado === "disponible");
  const totalValue = products.reduce((sum, product) => sum + Number(product.precio || 0), 0);

  return (
    <div className="seller-products-page">
      <section className="seller-page-header">
        <div>
          <span className="eyebrow"><Box size={16} /> Vendedor</span>
          <h1>Mis productos publicados</h1>
          <p>Revisa, pausa o elimina los productos que ya tienes visibles en FindMe.</p>
        </div>
        <div className="hero-actions">
          <Link className="primary-action" href="/vendedor/publicar-producto">
            <PackagePlus size={18} /> Subir producto
          </Link>
          <Link className="secondary-action" href="/vendedor/autopublicador-ia">
            <Rocket size={18} /> Publicar con IA
          </Link>
        </div>
      </section>

      <section className="seller-stats-row">
        <article><span>Total productos</span><strong>{products.length}</strong></article>
        <article><span>Disponibles</span><strong>{activeProducts.length}</strong></article>
        <article><span>Valor publicado</span><strong>{formatCurrency(totalValue)}</strong></article>
      </section>

      <section className="seller-product-list published-products-list">
        <div className="list-header">
          <h2>Inventario publicado</h2>
          <button className="secondary-mini" type="button" onClick={loadProducts}>
            <RefreshCw size={15} /> Actualizar
          </button>
        </div>
        {message ? <div className="inline-message">{message}</div> : null}
        {loading ? <div className="empty-state">Cargando productos...</div> : null}
        {!loading && !products.length ? <div className="empty-state">Aun no tienes productos publicados.</div> : null}
        {!loading ? products.map((product) => (
          <article className="seller-product-row" key={product.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={getProductImage(product)} alt={product.titulo || "Producto"} />
            <div>
              <h3>{product.titulo || "Producto sin titulo"}</h3>
              <p>{product.categoria || "Otros"} · {product.condicion || "Usado"} · {product.estado || "sin estado"}</p>
              <strong>{formatCurrency(product.precio)}</strong>
            </div>
            <div className="row-actions">
              <Link href={`/productos/${product.id}`} aria-label="Ver producto"><Eye size={17} /></Link>
              <button type="button" onClick={() => setProductStatus(product.id, product.estado === "disponible" ? "pausado" : "disponible")} aria-label="Pausar o activar"><PauseCircle size={17} /></button>
              <button type="button" onClick={() => deleteProduct(product.id)} aria-label="Eliminar producto"><Trash2 size={17} /></button>
            </div>
          </article>
        )) : null}
      </section>
    </div>
  );
}
