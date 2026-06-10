import { NextResponse } from "next/server";
import { z } from "zod";
import { fallbackProducts } from "@/lib/catalog-data";
import { generateGeminiText } from "@/lib/integrations/gemini";

type MapAssistantProduct = {
  title: string;
  category: string;
  seller: string;
  distance: string;
  municipality: string;
  price: number;
};

const requestSchema = z.object({
  query: z.string().min(1),
  products: z.array(z.object({
    title: z.string(),
    category: z.string(),
    seller: z.string(),
    distance: z.string(),
    municipality: z.string(),
    price: z.number()
  })).default([])
});

function fallbackReply(query: string, products: MapAssistantProduct[]) {
  const normalized = query.toLowerCase();
  const terms = normalized
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((term) => term.length > 2 && !["busco", "quiero", "necesito", "cerca", "barata", "barato", "nuevo", "nueva"].includes(term));
  const matches = products.filter((product) =>
    terms.length
      ? terms.every((term) => `${product.title} ${product.category} ${product.seller} ${product.municipality}`.toLowerCase().includes(term))
      : `${product.title} ${product.category} ${product.seller} ${product.municipality}`.toLowerCase().includes(normalized)
  );
  const selected = [...(matches.length ? matches : products)]
    .sort((a, b) => /barat|econom|precio|menos/i.test(query) ? a.price - b.price : Number(a.distance) - Number(b.distance))
    .slice(0, 3);

  return [
    selected.length
      ? `Te recomiendo revisar ${selected[0].title} de ${selected[0].seller}, esta a ${selected[0].distance} km y cuesta $${selected[0].price.toLocaleString("es-MX")}.`
      : "No encontre coincidencias exactas, pero puedes probar con categoria, precio o zona.",
    "Tambien puedes filtrar el mapa por categoria y abrir el detalle del producto para contactar al vendedor."
  ].join(" ");
}

export async function POST(request: Request) {
  try {
    const body = requestSchema.parse(await request.json());
    const products = body.products.length ? body.products : fallbackProducts;
    const provider = process.env.AI_ASSISTANT_PROVIDER || (process.env.GEMINI_API_KEY ? "gemini" : "openai");

    if (provider === "gemini") {
      const reply = await generateGeminiText([
        "Eres FindBot, asistente de catalogo de FindMe!. Ayudas a compradores a encontrar productos cercanos.",
        "Responde breve, directo y recomienda como usar busqueda, filtros o detalle de producto.",
        `Consulta: ${body.query}`,
        `Productos disponibles: ${JSON.stringify(products.slice(0, 12))}`
      ].join("\n"), process.env.GEMINI_MAP_ASSISTANT_MODEL || process.env.GEMINI_MODEL);

      return NextResponse.json({
        provider: reply ? "gemini" : "fallback",
        reply: reply || fallbackReply(body.query, products)
      });
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({
        provider: "fallback",
        reply: fallbackReply(body.query, products)
      });
    }

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MAP_ASSISTANT_MODEL || "gpt-4.1-mini",
        input: [
          "Eres FindBot, asistente de mapa de FindMe!. Ayudas a compradores a encontrar productos cercanos.",
          "Responde breve, directo y recomienda como usar el mapa/filtros.",
          `Consulta: ${body.query}`,
          `Productos disponibles: ${JSON.stringify(products.slice(0, 12))}`
        ].join("\n")
      })
    });

    if (!response.ok) {
      throw new Error(await response.text());
    }

    const payload = await response.json();
    const reply = payload.output_text || fallbackReply(body.query, products);
    return NextResponse.json({ provider: "openai", reply });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo consultar FindBot.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
