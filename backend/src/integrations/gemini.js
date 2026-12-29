// Maliit na wrapper sa Gemini REST API. Backend lang ang tumatawag nito,
// kaya ang GEMINI_API_KEY ay hindi kailanman napupunta sa browser.
import { config } from "../config.js";

export const NOT_FOUND_MESSAGE = "This isn't in your reviewer.";

export function geminiConfigured() {
  return Boolean(config.geminiKey);
}

// Nagpapadala ng prompt at ibinabalik ang sagot bilang JSON.
export async function geminiJSON(prompt) {
  if (!config.geminiKey) throw new Error("GEMINI_API_KEY is not set");

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiModel)}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": config.geminiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      }),
      signal: AbortSignal.timeout(45_000),
    },
  );

  if (!res.ok) {
    throw new Error(`Gemini request failed with status ${res.status}`);
  }

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text.trim()) throw new Error("Gemini returned an empty response");

  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Gemini returned invalid JSON");
  }
}
