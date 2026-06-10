import { NextResponse } from "next/server";
import { extractWhatsAppTextMessages, forwardWhatsAppToN8n, sendWhatsAppText } from "@/lib/integrations/whatsapp";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  if (mode === "subscribe" && token && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new Response(challenge || "", { status: 200 });
  }

  return NextResponse.json({ error: "Token de verificacion invalido." }, { status: 403 });
}

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const messages = extractWhatsAppTextMessages(payload);
    const n8nResponse = await forwardWhatsAppToN8n({ payload, messages, source: "whatsapp" });

    await Promise.all(messages.map((message) => sendWhatsAppText(
      message.from,
      n8nResponse?.reply || "Recibimos tu producto en FindMe!. Estamos preparando tu publicacion con IA."
    )));

    return NextResponse.json({ ok: true, received: messages.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo procesar WhatsApp.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

