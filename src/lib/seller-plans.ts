export type SellerPlanCode = "gratis" | "local_basico" | "local_pro" | "premium_zona";

export type SellerPlanGroup = "starter" | "growth" | "premium";

export type SellerPlan = {
  code: SellerPlanCode;
  name: string;
  description: string;
  price: number;
  limit: number;
  group: SellerPlanGroup;
  featured?: boolean;
  premium?: boolean;
  features: string[];
};

export type SellerAddon = {
  id: string;
  title: string;
  text: string;
  requiredPlan: SellerPlanCode;
};

export const sellerPlanOrder: SellerPlanCode[] = ["gratis", "local_basico", "local_pro", "premium_zona"];

export const sellerPlanLabels: Record<SellerPlanCode, string> = {
  gratis: "Gratis",
  local_basico: "Local Basico",
  local_pro: "Local Pro",
  premium_zona: "Premium Zona"
};

export const sellerPlans: SellerPlan[] = [
  {
    code: "gratis",
    name: sellerPlanLabels.gratis,
    description: "Perfil basico para aparecer en FindMe! y validar tus primeros productos.",
    price: 0,
    limit: 5,
    group: "starter",
    features: ["Perfil basico de vendedor", "Hasta 5 productos activos", "Contacto por chat limitado", "Ubicacion visible en mapa"]
  },
  {
    code: "local_basico",
    name: sellerPlanLabels.local_basico,
    description: "Para negocios que quieren un catalogo local ordenado sin gastar de mas.",
    price: 79,
    limit: 25,
    group: "starter",
    features: ["Hasta 25 productos activos", "Perfil de local editable", "Metricas simples", "Aparicion por categoria"]
  },
  {
    code: "local_pro",
    name: sellerPlanLabels.local_pro,
    description: "Automatiza publicaciones, mejora tu visibilidad y mide leads reales a precio local.",
    price: 199,
    limit: 150,
    group: "growth",
    featured: true,
    features: ["Auto Publicador IA incluido", "Generador de banners IA", "Publicaciones programadas", "Plantillas IA", "Dashboard de leads"]
  },
  {
    code: "premium_zona",
    name: sellerPlanLabels.premium_zona,
    description: "Para negocios que quieren destacar en su zona con campanas y analitica avanzada.",
    price: 399,
    limit: 500,
    group: "premium",
    premium: true,
    features: ["Prioridad alta por zona", "Campanas destacadas", "Analitica avanzada", "Soporte mensual para optimizacion"]
  }
];

export const sellerAddons: SellerAddon[] = [
  {
    id: "autopublicador_ia",
    title: "Auto Publicador IA",
    text: "Genera titulos, descripciones, etiquetas y vista previa desde tus fotos.",
    requiredPlan: "local_pro"
  },
  {
    id: "banners_ia",
    title: "Banners IA",
    text: "Crea piezas visuales para destacar promociones en el carrusel de FindMe.",
    requiredPlan: "local_pro"
  },
  {
    id: "publicaciones_programadas",
    title: "Publicaciones programadas",
    text: "Agenda anuncios y campanas para mantener activo tu negocio.",
    requiredPlan: "local_pro"
  },
  {
    id: "plantillas_ia",
    title: "Plantillas IA",
    text: "Usa textos comerciales por categoria, tono y objetivo de venta.",
    requiredPlan: "local_pro"
  },
  {
    id: "leads_dashboard",
    title: "Dashboard de leads",
    text: "Revisa mensajes, vistas e interacciones para medir el valor de FindMe!.",
    requiredPlan: "local_pro"
  }
];

export function normalizeSellerPlan(value: unknown): SellerPlanCode {
  const plan = String(value || "gratis").toLowerCase().trim();
  return sellerPlanOrder.includes(plan as SellerPlanCode) ? (plan as SellerPlanCode) : "gratis";
}

export function meetsSellerPlan(requiredPlan: SellerPlanCode, currentPlan: SellerPlanCode) {
  return sellerPlanOrder.indexOf(currentPlan) >= sellerPlanOrder.indexOf(requiredPlan);
}

export function highestSellerPlan(first: SellerPlanCode, second: SellerPlanCode) {
  return sellerPlanOrder.indexOf(first) >= sellerPlanOrder.indexOf(second) ? first : second;
}

export function formatPlanPrice(value: number) {
  return value === 0 ? "$0" : `$${value.toLocaleString("es-MX")}`;
}
