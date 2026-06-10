import type { Database } from "@/lib/supabase/types";

export type ProductRow = Database["public"]["Tables"]["productos"]["Row"];

export type ProductWithSeller = ProductRow & {
  usuarios?: {
    nombre_completo: string | null;
    calificacion: number | null;
    avatar_url?: string | null;
  } | null;
  negocios_locales?: {
    id?: string | null;
    slug?: string | null;
    nombre: string | null;
    categoria?: string | null;
    calificacion: number | null;
    verificado?: boolean | null;
    logo_url?: string | null;
  } | null;
};

export const fallbackProductImage = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='800' viewBox='0 0 1200 800'%3E%3Crect width='1200' height='800' fill='%23f4f7fb'/%3E%3Crect x='430' y='260' width='340' height='240' rx='36' fill='%23ffffff' stroke='%23d7dfeb' stroke-width='8'/%3E%3Cpath d='M500 455l70-82 55 63 42-46 80 95H470z' fill='%23554df6' opacity='.86'/%3E%3Ccircle cx='690' cy='335' r='32' fill='%2310b981' opacity='.85'/%3E%3Ctext x='600' y='575' text-anchor='middle' font-family='Arial, sans-serif' font-size='48' font-weight='700' fill='%23111827'%3EProducto sin foto%3C/text%3E%3Ctext x='600' y='630' text-anchor='middle' font-family='Arial, sans-serif' font-size='30' fill='%236b7280'%3EFindMe%3C/text%3E%3C/svg%3E";
const oldLaptopFallbackImage = "images.unsplash.com/photo-1516321318423";

export function formatCurrency(value: number | null | undefined) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0
  }).format(Number(value || 0));
}

export function getProductSeller(product: ProductWithSeller) {
  return product.negocios_locales?.nombre || product.usuarios?.nombre_completo || "Vendedor FindMe";
}

export function getProductImage(product: Pick<ProductRow, "imagen_url">) {
  return product.imagen_url && !product.imagen_url.includes(oldLaptopFallbackImage)
    ? product.imagen_url
    : fallbackProductImage;
}
