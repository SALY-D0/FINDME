import Link from "next/link";
import { Heart, MapPin, Star, Store, UserRound } from "lucide-react";
import type { ProductSummary } from "@/components/catalog/types";

type ProductCardProps = {
  product: ProductSummary;
};

export function ProductCard({ product }: ProductCardProps) {
  const productHref = `/productos/${product.id}`;

  return (
    <article className="product-card">
      <div className="product-media">
        <Link href={productHref}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={product.image} alt={product.title} />
        </Link>
        <div className="product-badges">
          {product.isBusiness ? <span className="badge-tag green">Negocio local</span> : null}
          {product.condition === "Nuevo" ? <span className="badge-tag dark">Nuevo</span> : null}
        </div>
        <button className="favorite-btn" type="button" aria-label="Guardar producto">
          <Heart size={18} />
        </button>
      </div>

      <div className="product-body">
        {product.localHref ? (
          <Link className="seller-line store-seller-link" href={product.localHref}>
            <Store size={15} />
            <span>{product.seller}</span>
          </Link>
        ) : (
          <div className="seller-line">
            <UserRound size={15} />
            <span>{product.seller}</span>
          </div>
        )}
        <Link href={productHref}>
          <h3 className="product-title">{product.title}</h3>
        </Link>
        <div className="price-row">
          <div className="price">${product.price.toLocaleString("es-MX")}</div>
          <div className="seller-rating"><Star size={14} /> {product.rating.toFixed(1)}</div>
        </div>
        <p className="product-description">{product.description}</p>
        <div className="meta-row">
          <span><MapPin size={14} /> {product.distance} km</span>
          <span>{product.municipality}</span>
          {product.localHref ? <Link className="store-link" href={product.localHref}><Store size={14} /> Ver tienda</Link> : null}
        </div>
      </div>
    </article>
  );
}
