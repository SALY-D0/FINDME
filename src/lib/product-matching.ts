export type ProductSearchCandidate = {
  id: string;
  title: string;
  description?: string;
  category: string;
  condition?: string;
  image?: string;
  seller: string;
  distance: string;
  municipality: string;
  price: number;
  latitude?: number;
  longitude?: number;
  isBusiness?: boolean;
  localHref?: string;
};

const stopWords = new Set([
  "busco",
  "buscar",
  "quiero",
  "necesito",
  "cerca",
  "aqui",
  "ahi",
  "para",
  "con",
  "una",
  "uno",
  "unos",
  "unas",
  "del",
  "los",
  "las",
  "que",
  "hay",
  "ver",
  "mapa",
  "producto",
  "productos"
]);

export function normalizeMatchText(value = "") {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function queryTerms(query: string) {
  return normalizeMatchText(query)
    .split(" ")
    .filter((term) => term.length > 2 && !stopWords.has(term));
}

function scoreProduct(query: string, product: ProductSearchCandidate) {
  const terms = queryTerms(query);
  if (!terms.length) return 1;

  const fields = {
    title: normalizeMatchText(product.title),
    category: normalizeMatchText(product.category),
    seller: normalizeMatchText(product.seller),
    municipality: normalizeMatchText(product.municipality),
    condition: normalizeMatchText(product.condition || ""),
    description: normalizeMatchText(product.description || "")
  };

  return terms.reduce((score, term) => {
    if (fields.title.includes(term)) return score + 5;
    if (fields.category.includes(term)) return score + 4;
    if (fields.seller.includes(term)) return score + 3;
    if (fields.description.includes(term)) return score + 2;
    if (fields.municipality.includes(term) || fields.condition.includes(term)) return score + 1;
    return score;
  }, 0);
}

export function getProductSearchMatches<T extends ProductSearchCandidate>(query: string, products: T[], limit = 3): T[] {
  const wantsCheaper = /barat|econom|precio|menos|rebaja|oferta/i.test(query);
  const scored = products
    .map((product) => ({ product, score: scoreProduct(query, product) }))
    .filter((item) => item.score > 0);

  const candidates = scored.length
    ? scored
    : products.map((product) => ({ product, score: 0 }));

  return candidates
    .sort((a, b) => {
      if (wantsCheaper) return a.product.price - b.product.price;
      if (b.score !== a.score) return b.score - a.score;
      return Number(a.product.distance) - Number(b.product.distance);
    })
    .slice(0, limit)
    .map((item) => item.product);
}
