import { NextRequest } from "next/server";
import { DEFAULT_MODEL } from "@/lib/ai/models";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { text, targetLang } = await req.json();

    if (!text || typeof text !== "string") {
      return Response.json({ error: "Missing text" }, { status: 400 });
    }
    if (!targetLang || typeof targetLang !== "string") {
      return Response.json({ error: "Missing targetLang" }, { status: 400 });
    }
    if (text.length < 20) {
      return Response.json({ text });
    }

    const apiKey =
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      process.env.NEXT_PUBLIC_GEMINI_API_KEY;

    if (!apiKey) {
      console.warn("[translate] no API key found");
      return Response.json({ text });
    }

    const prompt = [
      `Translate the following academic abstract to ${targetLang}.`,
      `Keep technical terms in the original language when appropriate.`,
      `Return ONLY the translation — no preamble, no explanation, no quotes.`,
      ``,
      `Abstract:`,
      text,
    ].join("\n");

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${DEFAULT_MODEL}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 2048,
          },
        }),
      }
    );

    if (!res.ok) {
      console.warn("[translate] Gemini error:", res.status);
      return Response.json({ text });
    }

    const data = await res.json();
    const translated =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";

    return Response.json({ text: translated || text });
  } catch (err: any) {
    console.error("[translate] error:", err);
    return Response.json({ text: "" }, { status: 500 });
  }
}