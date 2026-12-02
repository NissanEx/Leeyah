"use client";

import { useState, useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  LayoutGrid,
  List,
  ArrowRight,
  BookOpen,
  Bookmark,
  Trash2,
  ExternalLink,
  FileText,
  Filter,
  Star,
  Loader2,
  AlertCircle,
  Upload,
  X,
} from "lucide-react";

/* ============================================================
   Types
   ============================================================ */
type Tab = "Semua" | "Terbaru" | "Populer";
type ViewMode = "grid" | "list";

type SavedRef = {
  id: string;
  title: string;
  authors: string[];
  year: number | null;
  doi: string | null;
  publisher: string | null;
  citations: number;
  abstract: string | null;
  pdf_url: string | null;
  source: string;
  saved_at: string;
  note?: string;
};

/* ============================================================
   Constants
   ============================================================ */
const tabs: Tab[] = ["Semua", "Terbaru", "Populer"];

/* ============================================================
   Sort helper
   ============================================================ */
function sortByTab(items: SavedRef[], tab: Tab): SavedRef[] {
  const copy = [...items];
  switch (tab) {
    case "Terbaru":
      return copy.sort(
        (a, b) => new Date(b.saved_at).getTime() - new Date(a.saved_at).getTime()
      );
    case "Populer":
      return copy.sort((a, b) => b.citations - a.citations);
    default:
      return copy;
  }
}

/* ============================================================
   Illustrations
   ============================================================ */

function HeroIllustration() {
  return (
    <img
      src="/images/me.png"
      alt="Ilustrasi"
      className="h-20 w-20 select-none object-contain drop-shadow-sm sm:h-28 sm:w-28 md:h-40 md:w-40 lg:h-48 lg:w-48"
    />
  );
}

function FolderIllustration() {
  return (
    <div className="relative flex h-20 w-24 items-center justify-center">
      <div className="absolute inset-0 rounded-full bg-[#F3E8FF] opacity-70" />
      <svg viewBox="0 0 100 80" className="relative z-10 h-16 w-20" fill="none">
        <path
          d="M15 25 L40 25 L48 33 L85 33 L85 65 L15 65 Z"
          stroke="#1E293B"
          strokeWidth="2.5"
          strokeLinejoin="round"
          fill="white"
        />
        <path
          d="M15 25 L15 65"
          stroke="#1E293B"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

function BookmarkIllustration() {
  return (
    <div className="relative flex h-20 w-24 items-center justify-center">
      <div className="absolute inset-0 rounded-full bg-[#E0F2FE] opacity-70" />
      <svg viewBox="0 0 100 80" className="relative z-10 h-16 w-16" fill="none">
        <path
          d="M30 20 L70 20 L70 65 L50 52 L30 65 Z"
          stroke="#1E293B"
          strokeWidth="2.5"
          strokeLinejoin="round"
          fill="white"
        />
        <path
          d="M40 32 L60 32 M40 42 L60 42"
          stroke="#1E293B"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

/* ============================================================
   Page
   ============================================================ */

export default function ReferensiPage() {
  const router = useRouter();

  /* UI state */
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<Tab>("Semua");
  const [view, setView] = useState<ViewMode>("grid");

  /* Data state — placeholder dulu (belum terhubung ke backend) */
  const [references, setReferences] = useState<SavedRef[]>([]);
  const [loading, setLoading] = useState(true);

  /* Simulasi fetch — nanti ganti dengan API real */
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  /* Filter by search query */
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return references;

    return references.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.authors.some((a) => a.toLowerCase().includes(q)) ||
        r.publisher?.toLowerCase().includes(q)
    );
  }, [references, query]);

  const sorted = useMemo(
    () => sortByTab(filtered, activeTab),
    [filtered, activeTab]
  );

  const featured = sorted[0];
  const sideA = sorted[1];
  const sideB = sorted[2];
  const rest = sorted.slice(3);

  /* Handle hapus */
  const handleRemove = (id: string) => {
    if (!confirm("Hapus referensi ini?")) return;
    setReferences((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F9FA] font-sans text-[#1E293B] antialiased selection:bg-[#1e88e5] selection:text-white">
      {/* ==================== MAIN ==================== */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 pb-16 pt-10 sm:px-10">
        {/* Hero — Greeting + Search */}
        <section className="mb-12 grid grid-cols-[100px_1fr] items-center gap-4 sm:grid-cols-[140px_1fr] sm:gap-6 md:grid-cols-[220px_1fr]">
          <div className="flex justify-start">
            <HeroIllustration />
          </div>

          <div className="flex min-w-0 flex-col justify-center">
            <p className="mb-1 text-base font-normal text-gray-800 sm:text-lg md:text-xl">
              Koleksi kamu,
            </p>
            <h1 className="mb-4 text-xl font-extrabold tracking-tight text-black sm:mb-6 sm:text-2xl md:mb-8 md:text-4xl lg:text-5xl">
              Semua jurnal yang kamu simpan.
            </h1>

            <div className="relative flex w-full items-center rounded-full border border-gray-100 bg-white p-1.5 pl-5 shadow-[0_4px_25px_rgba(0,0,0,0.04)] transition-all focus-within:shadow-[0_6px_30px_rgba(0,0,0,0.08)] sm:p-2 sm:pl-6">
              <Search size={16} className="shrink-0 text-gray-400 sm:hidden" />
              <Search
                size={18}
                className="hidden shrink-0 text-gray-400 sm:block"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari di koleksi kamu..."
                className="mx-2 w-full bg-transparent text-sm text-gray-800 placeholder-gray-300 focus:outline-none sm:text-base"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Bersihkan"
                  className="mr-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Tabs + View toggle + Filter */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex gap-8">
            {tabs.map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  disabled={loading}
                  className={`relative pb-2 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    active
                      ? "text-black"
                      : "text-gray-400 hover:text-gray-700"
                  }`}
                >
                  {tab}
                  {active && (
                    <span className="absolute bottom-0 left-1/2 h-1 w-4 -translate-x-1/2 rounded-full bg-[#1e88e5]" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {/* Filter (placeholder) */}
            <button
              type="button"
              className="hidden items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-600 transition-colors hover:border-[#1e88e5] hover:text-[#1e88e5] sm:flex"
            >
              <Filter size={13} />
              Filter
            </button>

            {/* Grid/List toggle */}
            <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setView("list")}
                aria-label="Tampilan list"
                aria-pressed={view === "list"}
                className={`flex h-8 w-8 items-center justify-center rounded-md transition-all ${
                  view === "list"
                    ? "bg-[#1e88e5] text-white shadow-sm"
                    : "text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                }`}
              >
                <List size={16} />
              </button>
              <button
                type="button"
                onClick={() => setView("grid")}
                aria-label="Tampilan grid"
                aria-pressed={view === "grid"}
                className={`flex h-8 w-8 items-center justify-center rounded-md transition-all ${
                  view === "grid"
                    ? "bg-[#1e88e5] text-white shadow-sm"
                    : "text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                }`}
              >
                <LayoutGrid size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Info jumlah */}
        {!loading && sorted.length > 0 && (
          <div className="mb-6 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Total tersimpan
              </p>
              <h2 className="text-xl font-bold text-black">
                {sorted.length} jurnal
              </h2>
            </div>
            {query && (
              <span className="text-xs text-gray-400">
                Hasil filter untuk &ldquo;{query}&rdquo;
              </span>
            )}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 size={32} className="mb-3 animate-spin text-black" />
            <p className="text-sm text-gray-400">Memuat koleksi...</p>
          </div>
        )}

        {/* Empty state */}
        {!loading && sorted.length === 0 && (
          <EmptyState hasQuery={!!query.trim()} />
        )}

        {/* Data grid */}
        {!loading && sorted.length > 0 && (
          <div key={`${activeTab}-${view}`} className="animate-fade-in">
            {view === "grid" && (
              <>
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.1fr_1fr]">
                  {featured && (
                    <FeaturedRef ref_={featured} onRemove={handleRemove} />
                  )}

                  <div className="flex flex-col gap-6">
                    {sideA && (
                      <SmallRef
                        ref_={sideA}
                        badgeBg="bg-[#E0F2FE] text-slate-800"
                        illustration={<BookmarkIllustration />}
                        onRemove={handleRemove}
                      />
                    )}
                    {sideB && (
                      <SmallRef
                        ref_={sideB}
                        badgeBg="bg-[#FFE4E6] text-slate-800"
                        illustration={<FolderIllustration />}
                        onRemove={handleRemove}
                      />
                    )}
                  </div>
                </div>

                {rest.length > 0 && (
                  <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {rest.map((r, idx) => {
                      const bgOptions = [
                        "bg-[#DCFCE7] text-slate-800",
                        "bg-[#FEF3C7] text-slate-800",
                        "bg-[#FCE7F3] text-slate-800",
                      ];
                      return (
                        <SmallRef
                          key={r.id}
                          ref_={r}
                          badgeBg={bgOptions[idx % 3]}
                          illustration={<BookmarkIllustration />}
                          onRemove={handleRemove}
                        />
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {view === "list" && (
              <div className="space-y-3">
                {sorted.map((r) => (
                  <ListRef key={r.id} ref_={r} onRemove={handleRemove} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* CTA Upload PDF */}
        <div className="mt-10">
          <Link
            href="/referensi/upload"
            className="group flex items-center justify-between rounded-3xl border border-dashed border-gray-200 bg-white p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] transition-all hover:-translate-y-0.5 hover:border-[#1e88e5] hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)]"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#1e88e5]">
                <Upload size={20} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-black">
                  Upload PDF Sendiri
                </h3>
                <p className="text-xs text-gray-400">
                  Punya PDF penelitian? Upload dan ekstrak teksnya otomatis.
                </p>
              </div>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-full text-gray-400 transition-all group-hover:translate-x-1 group-hover:text-[#1e88e5]">
              <ArrowRight size={18} />
            </span>
          </Link>
        </div>
      </main>
    </div>
  );
}

/* ============================================================
   Empty State
   ============================================================ */

function EmptyState({ hasQuery }: { hasQuery: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-24 text-center">
      {/* Ilustrasi */}
      <div className="mb-6">
        <svg
          width="100"
          height="100"
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Folder */}
          <path
            d="M15 30 L42 30 L50 40 L85 40 L85 78 L15 78 Z"
            stroke="#1E293B"
            strokeWidth="2.5"
            strokeLinejoin="round"
            fill="white"
          />
          <path
            d="M15 30 L15 78"
            stroke="#1E293B"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Bookmark di dalam */}
          <path
            d="M45 52 L55 52 L55 68 L50 64 L45 68 Z"
            stroke="#1E293B"
            strokeWidth="2"
            strokeLinejoin="round"
            fill="#1e88e5"
          />
        </svg>
      </div>

      <h2 className="mb-2 text-2xl font-semibold text-[#1E293B]">
        {hasQuery ? "Tidak ditemukan" : "Belum ada referensi"}
      </h2>

      <p className="mb-2 max-w-md text-sm text-gray-500">
        {hasQuery
          ? "Tidak ada jurnal yang cocok dengan pencarianmu di koleksi ini."
          : "Setiap jurnal yang kamu simpan dari beranda akan muncul di sini."}
      </p>

      <p className="mb-8 text-xs text-gray-400">
        {hasQuery
          ? "Coba kata kunci lain atau hapus filter."
          : "Mulai cari jurnal di Beranda, lalu klik tombol Simpan."}
      </p>

      <Link
        href="/dashboard"
        className="rounded-full border border-[#1e88e5] px-6 py-2.5 text-sm font-semibold text-[#1e88e5] transition-colors hover:bg-[#1e88e5] hover:text-white"
      >
        Cari Jurnal Sekarang
      </Link>
    </div>
  );
}

/* ============================================================
   Featured Reference Card
   ============================================================ */

function FeaturedRef({
  ref_,
  onRemove,
}: {
  ref_: SavedRef;
  onRemove: (id: string) => void;
}) {
  const authors = ref_.authors.slice(0, 2).join(", ") || "Anonim";
  const year = ref_.year ?? "—";
  const citations = ref_.citations.toLocaleString("id-ID");
  const publisher = ref_.publisher || ref_.source;

  return (
    <div className="group relative flex w-full flex-col justify-between overflow-hidden rounded-3xl border border-gray-100/60 bg-white p-8 shadow-[0_4px_20px_rgba(0,0,0,0.03)] transition-all hover:shadow-[0_10px_35px_rgba(0,0,0,0.07)]">
      <div>
        <div className="mb-3 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-600">
            <Bookmark size={10} />
            TERSIMPAN
          </span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-gray-400">
            {new Date(ref_.saved_at).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </span>
        </div>

        <h2 className="mb-1.5 line-clamp-2 text-2xl font-extrabold capitalize leading-tight text-black sm:text-3xl">
          {ref_.title}
        </h2>
        <p className="mb-6 truncate text-xs font-semibold uppercase tracking-wider text-gray-400">
          {authors} · {year}
        </p>

        <div className="my-4 flex items-center gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[11px] font-bold text-[#1e88e5]">
              {year}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#1e88e5]">
                {publisher}
              </p>
              <p className="flex items-center gap-1 text-xs text-gray-400">
                <Star size={11} className="fill-amber-400 text-amber-400" />{" "}
                {citations} kutipan
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {ref_.pdf_url ? (
            <a
              href={ref_.pdf_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#E0F2FE] px-3 py-2 text-xs font-bold text-slate-800 transition-colors hover:bg-[#1e88e5] hover:text-white"
            >
              <FileText size={12} />
              Buka PDF
            </a>
          ) : (
            <span className="rounded-xl bg-gray-100 px-3 py-2 text-xs font-bold text-gray-500">
              Tidak ada PDF
            </span>
          )}

          {ref_.doi && (
            <a
              href={`https://doi.org/${ref_.doi}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 transition-colors hover:text-[#1e88e5]"
            >
              <ExternalLink size={12} />
              DOI
            </a>
          )}
        </div>

        <button
          type="button"
          onClick={() => onRemove(ref_.id)}
          aria-label="Hapus"
          className="flex h-9 w-9 items-center justify-center rounded-full text-gray-300 transition-colors hover:bg-red-50 hover:text-red-500"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   Small Reference Card
   ============================================================ */

function SmallRef({
  ref_,
  badgeBg,
  illustration,
  onRemove,
}: {
  ref_: SavedRef;
  badgeBg: string;
  illustration: ReactNode;
  onRemove: (id: string) => void;
}) {
  const year = ref_.year ?? "—";
  const citations = ref_.citations.toLocaleString("id-ID");
  const authors = ref_.authors.slice(0, 2).join(", ") || "Anonim";

  return (
    <div className="group flex w-full items-center justify-between rounded-3xl border border-gray-100/60 bg-white p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
      <div className="min-w-0 flex-1 pr-4">
        <h3 className="mb-1 line-clamp-2 text-lg font-extrabold capitalize leading-snug text-black">
          {ref_.title}
        </h3>
        <p className="mb-5 truncate text-xs text-gray-400">
          {authors} · {year}
        </p>

        <div className="flex items-center gap-3">
          <span
            className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold ${badgeBg}`}
          >
            {ref_.citations > 0 ? `${citations} Kutipan` : "Baru"}
          </span>
          <span className="truncate text-xs font-medium uppercase text-gray-400">
            {ref_.source}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <div className="hidden sm:block">{illustration}</div>
        <button
          type="button"
          onClick={() => onRemove(ref_.id)}
          aria-label="Hapus"
          className="flex h-8 w-8 items-center justify-center rounded-full text-gray-300 transition-colors hover:bg-red-50 hover:text-red-500"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   List Reference Card
   ============================================================ */

function ListRef({
  ref_,
  onRemove,
}: {
  ref_: SavedRef;
  onRemove: (id: string) => void;
}) {
  const year = ref_.year ?? "—";
  const citations = ref_.citations.toLocaleString("id-ID");
  const authors =
    ref_.authors.slice(0, 3).join(", ") +
    (ref_.authors.length > 3 ? ` +${ref_.authors.length - 3}` : "") ||
    "Anonim";

  return (
    <div className="group flex w-full items-start gap-4 rounded-2xl border border-gray-100/60 bg-white p-5 shadow-[0_2px_10px_rgba(0,0,0,0.02)] transition-all hover:-translate-y-0.5 hover:shadow-[0_6px_20px_rgba(0,0,0,0.06)]">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xs font-bold text-[#1e88e5]">
        {year}
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="mb-1 line-clamp-1 text-base font-bold capitalize leading-snug text-black">
          {ref_.title}
        </h3>
        <p className="mb-2 truncate text-xs text-gray-400">
          {authors} · {year}
        </p>

        {ref_.abstract && (
          <p className="mb-3 line-clamp-2 text-sm leading-relaxed text-gray-500">
            {ref_.abstract.replace(/<[^>]+>/g, "").slice(0, 200)}...
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[#E0F2FE] px-2 py-1 text-[10px] font-bold text-slate-800">
            {ref_.citations > 0 ? `${citations} Kutipan` : "Baru"}
          </span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-gray-400">
            {ref_.source}
          </span>
          {ref_.publisher && (
            <span className="truncate text-[10px] text-gray-400">
              · {ref_.publisher}
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {ref_.pdf_url && (
          <a
            href={ref_.pdf_url}
            target="_blank"
            rel="noreferrer"
            aria-label="Buka PDF"
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-blue-50 hover:text-[#1e88e5]"
          >
            <FileText size={14} />
          </a>
        )}
        <button
          type="button"
          onClick={() => onRemove(ref_.id)}
          aria-label="Hapus"
          className="flex h-8 w-8 items-center justify-center rounded-full text-gray-300 transition-colors hover:bg-red-50 hover:text-red-500"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}