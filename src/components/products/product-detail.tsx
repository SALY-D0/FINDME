"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Heart, MapPin, MessageCircle, ShieldHalf, Star, Store, UserRound } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { fallbackProductImage, formatCurrency, getProductSeller, type ProductWithSeller } from "@/lib/products";

type ProductDetailProps = {
  productId: string;
};

export function ProductDetail({ productId }: ProductDetailProps) {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [product, setProduct] = useState<ProductWithSeller | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProduct() {
      setLoading(true);
      const { data, error: productError } = await supabase
        .from("productos")
        .select("*,usuarios!vendedor_id(nombre_completo,calificacion,avatar_url),negocios_locales(id,slug,nombre,categoria,calificacion,verificado,logo_url)")
        .eq("id", productId)
        .maybeSingle();

      if (productError || !data) {
        setError(productError?.message || "Producto no encontrado.");
        setProduct(null);
      } else {
        setProduct(data as unknown as ProductWithSeller);
        setError("");
      }

      setLoading(false);
    }

    loadProduct();
  }, [productId, supabase]);

  if (loading) return <div className="empty-state">Cargando producto...</div>;
  if (error || !product) return <div className="empty-state">{error || "Producto no encontrado."}</div>;

  const seller = getProductSeller(product);
  const image = product.imagen_url || fallbackProductImage;
  const rating = Number(product.negocios_locales?.calificacion || product.usuarios?.calificacion || 5);
  const localId = product.negocio_id || product.negocios_locales?.id || "";
  const localHref = product.negocios_locales
    ? localId
      ? `/local?negocio=${encodeURIComponent(localId)}`
      : product.negocios_locales.slug
        ? `/local?slug=${encodeURIComponent(product.negocios_locales.slug)}`
        : "/local"
    : "";
  const sellerImage = product.negocios_locales?.logo_url || product.usuarios?.avatar_url || "";
  const sellerCardContent = (
    <>
      <div className="seller-avatar">
        {sellerImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={sellerImage} alt="" />
        ) : product.negocios_locales ? <Store size={22} /> : <UserRound size={22} />}
      </div>
      <div>
        <strong>{seller}</strong>
        <span><Star size={14} /> {rating.toFixed(1)} - {product.municipio || "Ciudad Lopez Mateos"}</span>
        {localHref ? <small>Ver tienda</small> : null}
      </div>
    </>
  );

  return (
    <div className="product-detail-page">
      <Link className="back-link" href="/">
        <ArrowLeft size={17} /> Volver al catalogo
      </Link>

      <section className="product-detail-grid">
        <div className="detail-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt={product.titulo || "Producto"} />
          <button className="favorite-btn detail-favorite" type="button" aria-label="Guardar producto">
            <Heart size={18} />
          </button>
          <div className="detail-thumbs" aria-label="Miniaturas del producto">
            <button className="active" type="button" aria-label="Imagen principal">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt="" />
            </button>
          </div>
        </div>

        <article className="detail-info">
          <div className="detail-badges">
            <span>{product.estado || "disponible"}</span>
            <span>{product.condicion || "Usado"}</span>
            {product.negocios_locales ? <span>Negocio local</span> : null}
          </div>
          <h1>{product.titulo || "Producto sin titulo"}</h1>
          <div className="detail-price">{formatCurrency(product.precio)}</div>
          <p>{product.descripcion || "Este producto aun no tiene descripcion detallada."}</p>

          {localHref ? (
            <Link className="seller-card seller-card-link" href={localHref}>
              {sellerCardContent}
            </Link>
          ) : (
            <div className="seller-card">
              {sellerCardContent}
            </div>
          )}

          <div className="detail-meta">
            <span><MapPin size={17} /> Entrega local</span>
            <span><ShieldHalf size={17} /> Recomienda punto seguro</span>
          </div>

          <div className="detail-actions">
            <Link className="primary-action" href="/chat"><MessageCircle size={18} /> Contactar vendedor</Link>
            {localHref ? <Link className="secondary-light-action" href={localHref}><Store size={18} /> Ver tienda</Link> : null}
            <Link className="secondary-light-action" href="/puntos-seguros"><ShieldHalf size={18} /> Ver puntos seguros</Link>
          </div>
        </article>
      </section>
    </div>
  );
}
