type OpenAITextOptions = {
  model?: string;
  input: string;
};

export function isOpenAIQuotaError(error: unknown) {
  if (!(error instanceof Error)) return false;
  return /insufficient_quota|exceeded your current quota|quota/i.test(error.message);
}

export async function generateOpenAIText({ model, input }: OpenAITextOptions) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: model || process.env.OPENAI_MODEL || "gpt-4.1-mini",
      input
    })
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  const payload = await response.json();
  return {
    text: payload.output_text || "",
    raw: payload
  };
}
