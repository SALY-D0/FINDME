import { z } from "zod";
import { generateGeminiText, parseGeminiJsonObject } from "@/lib/integrations/gemini";

export const autoPublisherGeneratedSchema = z.object({
  titulo: z.string().min(3),
  descripcion: z.string().min(12),
  categoria: z.string().min(2),
  condicion: z.string().min(2),
  precio_sugerido: z.coerce.number().positive(),
  caracteristicas: z.array(z.string()).default([]),
  etiquetas: z.array(z.string()).default([]),
  estado: z.string().default("disponible"),
  promocion: z.string().default("Publicacion lista para FindMe.")
});

export type AutoPublisherGenerated = z.infer<typeof autoPublisherGeneratedSchema>;

export type AutoPublisherInput = {
  nombre: string;
  categoria: string;
  condicion: string;
  precio: number;
  stock: number;
  notas: string;
  ubicacion?: string;
  source?: "web" | "whatsapp";
};

export type AutoPublisherResult = {
  provider: "openai" | "gemini" | "n8n" | "fallback";
  generated: AutoPublisherGenerated;
  raw?: unknown;
};

function fallbackContent(input: AutoPublisherInput): AutoPublisherResult {
  const basePrice = Number.isFinite(input.precio) && input.precio > 0 ? input.precio : 1;
  const title = `${input.nombre || "Producto local"} ${input.condicion || "Disponible"} listo para entrega`;

  return {
    provider: "fallback",
    generated: {
      titulo: title,
      descripcion:
        `${input.nombre || "Este producto"} esta disponible cerca de ${input.ubicacion || "Ciudad Lopez Mateos"}. ` +
        `${input.notas || "Ideal para compradores locales que buscan una entrega rapida y segura."}`,
      categoria: input.categoria || "General",
      condicion: input.condicion || "Disponible",
      precio_sugerido: Math.max(1, Math.round(basePrice * 1.08)),
      caracteristicas: [
        `${input.stock || 1} pieza(s) disponibles`,
        "Entrega local recomendada",
        "Publicacion preparada para FindMe"
      ],
      etiquetas: [input.categoria || "local", input.condicion || "disponible", "findme"].map((tag) => tag.toLowerCase()),
      estado: "disponible",
      promocion: "Activa promocion PRO si quieres aparecer en carrusel local durante 48 horas."
    }
  };
}

function buildPrompt(input: AutoPublisherInput) {
  return [
    "Eres el motor de Auto Publicador IA de FindMe!, marketplace hiperlocal para Ciudad Lopez Mateos y Cuautitlan Izcalli.",
    "Genera contenido comercial para una publicacion de producto local.",
    "Responde exclusivamente JSON valido con: titulo, descripcion, categoria, condicion, precio_sugerido, caracteristicas, etiquetas, estado, promocion.",
    `Datos: ${JSON.stringify(input)}`
  ].join("\n");
}

async function generateWithOpenAI(input: AutoPublisherInput): Promise<AutoPublisherResult | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.OPENAI_AUTO_PUBLISHER_MODEL || "gpt-4.1-mini",
      input: buildPrompt(input),
      text: {
        format: {
          type: "json_object"
        }
      }
    })
  });

  if (!response.ok) {
    throw new Error(`OpenAI respondio ${response.status}: ${await response.text()}`);
  }

  const raw = await response.json();
  const outputText = raw.output_text || raw.output?.flatMap((item: { content?: Array<{ text?: string }> }) => item.content || [])
    .map((item: { text?: string }) => item.text)
    .filter(Boolean)
    .join("");

  const parsed = autoPublisherGeneratedSchema.parse(JSON.parse(outputText));
  return { provider: "openai", generated: parsed, raw };
}

async function generateWithGemini(input: AutoPublisherInput): Promise<AutoPublisherResult | null> {
  const outputText = await generateGeminiText(buildPrompt(input), process.env.GEMINI_AUTO_PUBLISHER_MODEL || process.env.GEMINI_MODEL);
  if (!outputText) return null;

  const parsed = autoPublisherGeneratedSchema.parse(parseGeminiJsonObject(outputText));
  return { provider: "gemini", generated: parsed, raw: outputText };
}

async function generateWithN8n(input: AutoPublisherInput, imageCount: number): Promise<AutoPublisherResult | null> {
  const webhookUrl = process.env.N8N_AUTO_PUBLISHER_WEBHOOK_URL;
  if (!webhookUrl) return null;

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.N8N_WEBHOOK_SECRET ? { "x-findme-secret": process.env.N8N_WEBHOOK_SECRET } : {})
    },
    body: JSON.stringify({
      source: input.source || "web",
      imageCount,
      input
    })
  });

  if (!response.ok) {
    throw new Error(`n8n respondio ${response.status}: ${await response.text()}`);
  }

  const raw = await response.json();
  const generated = autoPublisherGeneratedSchema.parse(raw.generated || raw);
  return { provider: "n8n", generated, raw };
}

export async function generateAutoPublisherContent(input: AutoPublisherInput, imageCount = 0): Promise<AutoPublisherResult> {
  const provider = process.env.AUTO_PUBLISHER_PROVIDER || "openai";

  if (provider === "gemini") {
    return (await generateWithGemini(input)) || fallbackContent(input);
  }

  if (provider === "n8n") {
    return (await generateWithN8n(input, imageCount)) || fallbackContent(input);
  }

  if (provider === "openai") {
    return (await generateWithOpenAI(input)) || fallbackContent(input);
  }

  return fallbackContent(input);
}
