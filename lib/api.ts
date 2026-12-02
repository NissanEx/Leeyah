// lib/api.ts
import type { ApiJournal } from "./types";

export async function searchJournals(
  q: string,
  source: "crossref" | "meili" = "crossref",
  limit = 30
): Promise<{ items: ApiJournal[]; total: number }> {
  const url = new URL("/api/search", window.location.origin);
  url.searchParams.set("q", q);
  url.searchParams.set("source", source);
  url.searchParams.set("limit", String(limit));

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`Search failed: ${res.status}`);
  return res.json();
}
export type Journal = ApiJournal;