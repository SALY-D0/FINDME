export type ProductSummary = {
  id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  condition: string;
  image: string;
  seller: string;
  rating: number;
  distance: string;
  municipality: string;
  state: string;
  isBusiness: boolean;
  latitude: number;
  longitude: number;
  mapX: number;
  mapY: number;
  localHref?: string;
};

export type CatalogFilter = "all" | "budget" | "new" | "used" | "business";
