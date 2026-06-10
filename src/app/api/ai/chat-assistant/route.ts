import { NextResponse } from "next/server";
import { z } from "zod";
import { generateGeminiText } from "@/lib/integrations/gemini";

const messageSchema = z.object({
  from: z.enum(["me", "them", "assistant"]).default("me"),
  text: z.string().min(1),
  time: z.string().optional()
});

const requestSchema = z.object({
  mode: z.enum(["reply", "summary"]).default("reply"),
  query: z.string().optional().default(""),
  conversation: z.object({
    sellerName: z.string(),
    product: z.string(),
    role: z.string(),
    messages: z.array(messageSchema).default([])
  })
});

function fallbackAssistant(input: z.infer<typeof requestSchema>) {
  const messages = input.conversation.messages;
  const lastMessage = [...messages].reverse().find((message) => message.text)?.text || input.query;

  if (input.mode === "summary") {
    const pending = messages.some((message) => /precio|mejor precio|descuento/i.test(message.text))
      ? "Hay interes en negociar precio."
      : "No hay negociacion fuerte todavia.";

    return [
      `Resumen: conversacion sobre ${input.conversation.product} con ${input.conversation.sellerName}.`,
      pending,
      "Siguiente paso recomendado: confirmar disponibilidad, punto seguro y horario de entrega."
    ].join(" ");
  }

  if (/precio|barato|descuento|mejor/i.test(`${input.query} ${lastMessage}`)) {
    return "Puedes responder: Gracias. Me interesa, pero queria saber si puedes mejorar un poco el precio si paso por el producto hoy.";
  }

  if (/punto seguro|entrega|recoger|vernos/i.test(`${input.query} ${lastMessage}`)) {
    return "Puedes responder: Perfecto, prefiero coordinar la entrega en un punto seguro de FindMe. ¿Que horario te queda mejor hoy?";
  }

  return "Te sugiero mantenerlo claro: confirma disponibilidad, condicion del producto, forma de entrega y usa un punto seguro para cerrar la compra.";
}

export async function POST(request: Request) {
  try {
    const body = requestSchema.parse(await request.json());
    const provider = process.env.AI_ASSISTANT_PROVIDER || (process.env.GEMINI_API_KEY ? "gemini" : "openai");

    if (provider === "gemini") {
      const reply = await generateGeminiText([
        "Eres FindBot Chat, asistente de FindMe!, marketplace hiperlocal en Ciudad Lopez Mateos y Cuautitlan Izcalli.",
        "Ayudas a compradores y vendedores a redactar respuestas, resumir conversaciones, negociar con respeto y recomendar puntos seguros.",
        "Responde en espanol, breve, practico y sin inventar datos fuera del contexto.",
        `Modo: ${body.mode}`,
        `Consulta del usuario: ${body.query || "Sin consulta directa"}`,
        `Contexto: ${JSON.stringify(body.conversation)}`
      ].join("\n"), process.env.GEMINI_CHAT_ASSISTANT_MODEL || process.env.GEMINI_MODEL);

      return NextResponse.json({
        provider: reply ? "gemini" : "fallback",
        reply: reply || fallbackAssistant(body)
      });
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({
        provider: "fallback",
        reply: fallbackAssistant(body)
      });
    }

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_CHAT_ASSISTANT_MODEL || "gpt-4.1-mini",
        input: [
          "Eres FindBot Chat, asistente de FindMe!, marketplace hiperlocal en Ciudad Lopez Mateos y Cuautitlan Izcalli.",
          "Ayudas a compradores y vendedores a redactar respuestas, resumir conversaciones, negociar con respeto y recomendar puntos seguros.",
          "Responde en espanol, breve, practico y sin inventar datos fuera del contexto.",
          `Modo: ${body.mode}`,
          `Consulta del usuario: ${body.query || "Sin consulta directa"}`,
          `Contexto: ${JSON.stringify(body.conversation)}`
        ].join("\n")
      })
    });

    if (!response.ok) {
      throw new Error(await response.text());
    }

    const payload = await response.json();
    return NextResponse.json({
      provider: "openai",
      reply: payload.output_text || fallbackAssistant(body)
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo consultar FindBot Chat.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
