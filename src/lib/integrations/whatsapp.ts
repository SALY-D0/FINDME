type WhatsAppTextMessage = {
  from?: string;
  text?: {
    body?: string;
  };
};

type WhatsAppPayload = {
  entry?: Array<{
    changes?: Array<{
      value?: {
        messages?: WhatsAppTextMessage[];
      };
    }>;
  }>;
};

export function extractWhatsAppTextMessages(payload: WhatsAppPayload) {
  return (payload.entry || [])
    .flatMap((entry) => entry.changes || [])
    .flatMap((change) => change.value?.messages || [])
    .map((message) => ({
      from: message.from || "",
      text: message.text?.body || ""
    }))
    .filter((message) => message.from && message.text);
}

export async function forwardWhatsAppToN8n(payload: unknown) {
  const webhookUrl = process.env.N8N_WHATSAPP_WEBHOOK_URL;
  if (!webhookUrl) return null;

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.N8N_WEBHOOK_SECRET ? { "x-findme-secret": process.env.N8N_WEBHOOK_SECRET } : {})
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`n8n WhatsApp respondio ${response.status}: ${await response.text()}`);
  }

  return response.json().catch(() => null);
}

export async function sendWhatsAppText(to: string, body: string) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const graphVersion = process.env.WHATSAPP_GRAPH_API_VERSION;

  if (!token || !phoneNumberId || !graphVersion) {
    return { skipped: true, reason: "Faltan WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID o WHATSAPP_GRAPH_API_VERSION." };
  }

  const response = await fetch(`https://graph.facebook.com/${graphVersion}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body }
    })
  });

  if (!response.ok) {
    throw new Error(`WhatsApp Cloud API respondio ${response.status}: ${await response.text()}`);
  }

  return response.json();
}

