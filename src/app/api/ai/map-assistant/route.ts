import { NextResponse } from "next/server";
import { z } from "zod";
import { fallbackProducts } from "@/lib/catalog-data";
import { generateGeminiText } from "@/lib/integrations/gemini";
import { generateOpenAIText, isOpenAIQuotaError } from "@/lib/integrations/openai";
import { getProductSearchMatches } from "@/lib/product-matching";

type MapAssistantProduct = {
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

const requestSchema = z.object({
  query: z.string().min(1),
  products: z.array(z.object({
    id: z.string(),
    title: z.string(),
    description: z.string().optional(),
    category: z.string(),
    condition: z.string().optional(),
    image: z.string().optional(),
    seller: z.string(),
    distance: z.string(),
    municipality: z.string(),
    price: z.number(),
    latitude: z.number().optional(),
    longitude: z.number().optional(),
    isBusiness: z.boolean().optional(),
    localHref: z.string().optional()
  })).default([])
});

function fallbackReply(query: string, matches: MapAssistantProduct[]) {
  return [
    matches.length
      ? `Te encontre ${matches.length} opcion(es). La primera es ${matches[0].title} de ${matches[0].seller}, esta a ${matches[0].distance} km y cuesta $${matches[0].price.toLocaleString("es-MX")}.`
      : "No encontre coincidencias exactas, pero puedes probar con categoria, precio o zona.",
    "Te muestro las opciones para abrir el producto o centrarlo en el mapa."
  ].join(" ");
}

export async function POST(request: Request) {
  try {
    const body = requestSchema.parse(await request.json());
    const products = body.products.length ? body.products : fallbackProducts;
    const matches = getProductSearchMatches(body.query, products, 4);
    const provider = process.env.AI_ASSISTANT_PROVIDER || (process.env.GEMINI_API_KEY ? "gemini" : "openai");
    const prompt = [
      "Eres FindBot, asistente de mapa de FindMe!. Ayudas a compradores a encontrar productos cercanos.",
      "Responde breve y directo. No digas que el usuario busque en el mapa: la interfaz ya mostrara cards y centrara los puntos encontrados.",
      `Consulta: ${body.query}`,
      `Productos encontrados: ${JSON.stringify(matches.slice(0, 4))}`
    ].join("\n");

    if (provider === "gemini") {
      const reply = await generateGeminiText(prompt, process.env.GEMINI_MAP_ASSISTANT_MODEL || process.env.GEMINI_MODEL);

      return NextResponse.json({
        provider: reply ? "gemini" : "fallback",
        reply: reply || fallbackReply(body.query, matches),
        matches
      });
    }

    try {
      const result = await generateOpenAIText({
        model: process.env.OPENAI_MAP_ASSISTANT_MODEL,
        input: prompt
      });
      if (!result) {
        const reply = await generateGeminiText(prompt, process.env.GEMINI_MAP_ASSISTANT_MODEL || process.env.GEMINI_MODEL);
        return NextResponse.json({
          provider: reply ? "gemini" : "fallback",
          reply: reply || fallbackReply(body.query, matches),
          matches,
          fallbackFrom: "openai_missing_key"
        });
      }
      return NextResponse.json({ provider: "openai", reply: result?.text || fallbackReply(body.query, matches), matches });
    } catch (error) {
      if (!isOpenAIQuotaError(error)) throw error;
      const reply = await generateGeminiText(prompt, process.env.GEMINI_MAP_ASSISTANT_MODEL || process.env.GEMINI_MODEL);
      return NextResponse.json({
        provider: reply ? "gemini" : "fallback",
        reply: reply || fallbackReply(body.query, matches),
        matches,
        fallbackFrom: "openai_insufficient_quota"
      });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo consultar FindBot.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
