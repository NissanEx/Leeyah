import type { Journal } from "./api";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== "undefined" && window.location.hostname === "localhost"
    ? "http://localhost:8000"
    : "");

export type GrammarMatch = {
  message: string;
  offset: number;
  length: number;
  replacements: string[];
  ruleId: string;
  category: string;
};

export async function checkGrammar(
  text: string,
  language: "id" | "en"
): Promise<GrammarMatch[]> {
  if (!API_URL) throw new Error("API URL tidak dikonfigurasi");

  const res = await fetch(`${API_URL}/api/grammar/check`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, language }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Grammar check gagal: ${res.status}`);
  }

  const data = await res.json();
  return data.matches as GrammarMatch[];
}