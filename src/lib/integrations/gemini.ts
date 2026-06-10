type GeminiPart = {
  text?: string;
};

type GeminiResponse = {
  candidates?: Array<{
    content?: {
      parts?: GeminiPart[];
    };
  }>;
};

export async function generateGeminiText(prompt: string, model = process.env.GEMINI_MODEL || "gemini-2.5-flash-lite") {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) return null;

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }]
        }
      ]
    })
  });

  if (!response.ok) {
    throw new Error(`Gemini respondio ${response.status}: ${await response.text()}`);
  }

  const raw = await response.json() as GeminiResponse;
  return raw.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("").trim() || null;
}

export function parseGeminiJsonObject<T>(text: string): T {
  const clean = text
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();
  const jsonStart = clean.indexOf("{");
  const jsonEnd = clean.lastIndexOf("}");

  if (jsonStart === -1 || jsonEnd === -1) {
    throw new Error("Gemini no devolvio JSON valido.");
  }

  return JSON.parse(clean.slice(jsonStart, jsonEnd + 1)) as T;
}
