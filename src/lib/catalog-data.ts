import type { SupabaseClient } from "@supabase/supabase-js";
import type { ProductSummary } from "@/components/catalog/types";
import type { Database } from "@/lib/supabase/types";

type RawProduct = {
  id: string;
  negocio_id?: string | null;
  titulo: string | null;
  descripcion: string | null;
  precio: number | null;
  categoria: string | null;
  condicion: string | null;
  imagen_url: string | null;
  municipio: string | null;
  estado: string | null;
  latitud: number | null;
  longitud: number | null;
  usuarios?: { nombre_completo: string | null; calificacion: number | null } | null;
  negocios_locales?: { id?: string | null; slug?: string | null; nombre: string | null; calificacion: number | null } | null;
};

const fallbackImage = "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=900";
const center = { latitude: 19.5585, longitude: -99.2616 };

export const fallbackProducts: ProductSummary[] = [
  {
    id: "demo-taladro",
    title: "Taladro inalambrico 20V",
    description: "Herramienta lista para entrega local, ideal para reparaciones del hogar.",
    price: 1499,
    category: "Herramientas",
    condition: "Nuevo",
    image: "https://images.unsplash.com/photo-1504148455328-c376907d081c?w=900",
    seller: "Ferreteria Local",
    rating: 4.9,
    distance: "1.2",
    municipality: "Ciudad Lopez Mateos",
    state: "disponible",
    isBusiness: true,
    latitude: 19.5632,
    longitude: -99.2568,
    mapX: 56,
    mapY: 38,
    localHref: "/local"
  },
  {
    id: "demo-silla",
    title: "Silla gamer ergonomica",
    description: "Silla seminueva con respaldo reclinable y entrega en punto seguro.",
    price: 3500,
    category: "Hogar",
    condition: "Usado",
    image: "https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?w=900",
    seller: "Fernando Ruiz",
    rating: 4.8,
    distance: "2.4",
    municipality: "Cuautitlan Izcalli",
    state: "disponible",
    isBusiness: false,
    latitude: 19.6022,
    longitude: -99.2157,
    mapX: 71,
    mapY: 62
  },
  {
    id: "demo-audifonos",
    title: "Audifonos Bluetooth sellados",
    description: "Audifonos nuevos con estuche, entrega inmediata en zona local.",
    price: 780,
    category: "Tecnologia",
    condition: "Nuevo",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900",
    seller: "TecnoLocal Izcalli",
    rating: 4.7,
    distance: "1.8",
    municipality: "Cuautitlan Izcalli",
    state: "disponible",
    isBusiness: true,
    latitude: 19.5868,
    longitude: -99.2349,
    mapX: 64,
    mapY: 48,
    localHref: "/local"
  }
];

export function normalizeText(value = "") {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

function distanceKm(latitude: number, longitude: number) {
  const earthRadius = 6371;
  const dLat = (latitude - center.latitude) * Math.PI / 180;
  const dLng = (longitude - center.longitude) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(center.latitude * Math.PI / 180) *
      Math.cos(latitude * Math.PI / 180) *
      Math.sin(dLng / 2) ** 2;
  return (earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1);
}

function mapPosition(latitude: number, longitude: number, index: number) {
  const x = Math.min(88, Math.max(12, 50 + (longitude - center.longitude) * 420 + (index % 3) * 4));
  const y = Math.min(84, Math.max(16, 50 - (latitude - center.latitude) * 420 + (index % 2) * 5));
  return { mapX: Number(x.toFixed(1)), mapY: Number(y.toFixed(1)) };
}

export function mapCatalogProduct(product: RawProduct, index = 0): ProductSummary {
  const business = product.negocios_locales || null;
  const seller = business?.nombre || product.usuarios?.nombre_completo || "Vendedor FindMe";
  const localId = product.negocio_id || business?.id || "";
  const localHref = business
    ? localId
      ? `/local?negocio=${encodeURIComponent(localId)}`
      : business.slug
        ? `/local?slug=${encodeURIComponent(business.slug)}`
        : "/local"
    : undefined;
  const latitude = Number(product.latitud || center.latitude + (index - 1) * 0.012);
  const longitude = Number(product.longitud || center.longitude + (index - 1) * 0.013);
  const position = mapPosition(latitude, longitude, index);

  return {
    id: product.id,
    title: product.titulo || "Producto sin titulo",
    description: product.descripcion || "Producto disponible en FindMe.",
    price: Number(product.precio || 0),
    category: product.categoria || "Otros",
    condition: product.condicion || "Usado",
    image: product.imagen_url || fallbackImage,
    seller,
    rating: Number(business?.calificacion || product.usuarios?.calificacion || 5),
    distance: distanceKm(latitude, longitude),
    municipality: product.municipio || "Ciudad Lopez Mateos",
    state: product.estado || "disponible",
    isBusiness: Boolean(business),
    latitude,
    longitude,
    localHref,
    ...position
  };
}

export async function fetchCatalogProducts(supabase: SupabaseClient<Database>, limit = 48) {
  const { data, error } = await supabase
    .from("productos")
    .select("id,negocio_id,titulo,descripcion,precio,categoria,condicion,imagen_url,municipio,estado,latitud,longitud,usuarios!vendedor_id(nombre_completo,calificacion),negocios_locales(id,slug,nombre,calificacion)")
    .eq("estado", "disponible")
    .order("creado_en", { ascending: false })
    .limit(limit);

  if (error) throw error;

  const mapped = ((data || []) as unknown as RawProduct[]).map(mapCatalogProduct);
  return mapped.length ? mapped : fallbackProducts;
}

export function filterCatalogProducts(products: ProductSummary[], query: string, filters: {
  category?: string;
  condition?: string;
  maxPrice?: number;
  municipality?: string;
  onlyBusiness?: boolean;
}) {
  const normalizedQuery = normalizeText(query);

  return products.filter((product) => {
    const matchesQuery = !normalizedQuery || [
      product.title,
      product.description,
      product.category,
      product.seller,
      product.municipality
    ].some((value) => normalizeText(value).includes(normalizedQuery));

    if (!matchesQuery) return false;
    if (filters.category && filters.category !== "Todas" && product.category !== filters.category) return false;
    if (filters.condition && filters.condition !== "Todas" && product.condition !== filters.condition) return false;
    if (filters.municipality && filters.municipality !== "Todos" && product.municipality !== filters.municipality) return false;
    if (filters.maxPrice && product.price > filters.maxPrice) return false;
    if (filters.onlyBusiness && !product.isBusiness) return false;
    return true;
  });
}
