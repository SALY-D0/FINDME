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

export const fallbackProductImage = "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200";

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
  return product.imagen_url || fallbackProductImage;
}
