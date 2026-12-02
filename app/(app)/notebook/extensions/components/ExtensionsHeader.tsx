"use client";

import { Search, X } from "lucide-react";

type Props = {
  total: number;
  installedCount: number;
  query: string;
  onQueryChange: (q: string) => void;
  loading?: boolean;
};

export default function ExtensionsHeader({
  total,
  installedCount,
  query,
  onQueryChange,
  loading = false,
}: Props) {
  return (
    <div className="shrink-0 px-6 pb-4 pt-8">
      <h1 className="text-3xl font-bold text-gray-900">Extensions</h1>

      {/* Subtitle — skeleton saat loading */}
      {loading ? (
        <div className="mt-1 flex items-center gap-2">
          <div className="h-3 w-16 animate-pulse rounded bg-gray-200" />
          <div className="h-3 w-1 rounded bg-gray-200" />
          <div className="h-3 w-16 animate-pulse rounded bg-gray-200" />
        </div>
      ) : (
        <p className="mt-1 text-sm text-gray-500">
          {installedCount} terpasang · {total} tersedia
        </p>
      )}

      {/* Search */}
      <div className="mt-5 flex items-center gap-2 rounded-full bg-white py-1.5 pl-5 pr-1.5 shadow-[0_4px_25px_rgba(0,0,0,0.06)] transition-shadow focus-within:shadow-[0_6px_30px_rgba(0,0,0,0.1)]">
        <Search size={16} className="shrink-0 text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Cari judul, penulis, atau kata..."
          disabled={loading}
          className="w-full bg-transparent text-sm text-gray-800 placeholder-gray-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
        />
        {query ? (
          <button
            type="button"
            onClick={() => onQueryChange("")}
            aria-label="Bersihkan"
            className="shrink-0 rounded-full p-2 text-gray-400 transition-colors hover:text-gray-700"
          >
            <X size={14} />
          </button>
        ) : (
          <button
            type="button"
            disabled={loading}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1e88e5] text-white shadow-md shadow-blue-500/20 transition-all hover:bg-[#1e6bc2] active:scale-95 disabled:opacity-50"
          >
            <Search size={15} strokeWidth={2.5} />
          </button>
        )}
      </div>
    </div>
  );
}