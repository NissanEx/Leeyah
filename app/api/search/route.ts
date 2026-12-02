import { NextRequest, NextResponse } from "next/server";
import type { ApiJournal } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CONTACT = process.env.CROSSREF_CONTACT_EMAIL ?? "";
const UA = `JournalFinder/1.0 (mailto:${CONTACT})`;

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  const source = req.nextUrl.searchParams.get("source") ?? "crossref";
  const limit = Math.min(Number(req.nextUrl.searchParams.get("limit") ?? 30), 100);

  if (!q) return NextResponse.json({ items: [], total: 0 });
  if (source !== "crossref")
    return NextResponse.json({ items: [], error: "unknown source" }, { status: 400 });

  const url = new URL("https://api.crossref.org/works");
  url.searchParams.set("query", q);
  url.searchParams.set("rows", String(limit));
  url.searchParams.set(
    "select",
    "DOI,title,author,issued,is-referenced-by-count,container-title,publisher,abstract,URL,link"
  );
  if (CONTACT) url.searchParams.set("mailto", CONTACT);

  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "application/json" },
    next: { revalidate: 60 },
  });

  if (!res.ok)
    return NextResponse.json({ items: [], error: `Crossref ${res.status}` }, { status: 502 });

  const data = await res.json();
  const items: ApiJournal[] = (data?.message?.items ?? []).map((it: any) => {
    const authors = (it.author ?? [])
      .map((a: any) => [a.given, a.family].filter(Boolean).join(" "))
      .filter(Boolean);
    const pdf = (it.link ?? []).find(
      (l: any) => l["content-type"] === "application/pdf"
    )?.URL;
    return {
      id: it.DOI ?? crypto.randomUUID(),
      title: (it.title?.[0] ?? "Untitled").replace(/<[^>]+>/g, "").trim(),
      authors,
      year: it.issued?.["date-parts"]?.[0]?.[0] ?? null,
      citations: it["is-referenced-by-count"] ?? 0,
      source: it["container-title"]?.[0] ?? "Crossref",
      publisher: it.publisher,
      abstract: it.abstract ?? "",
      doi: it.DOI,
      url: it.URL,
      pdf_url: pdf,
    };
  });

  return NextResponse.json({
    items,
    total: data?.message?.["total-results"] ?? items.length,
  });
}