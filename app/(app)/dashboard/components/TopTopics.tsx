"use client";

import Link from "next/link";
import Image from "next/image";
import { Loader2 } from "lucide-react";
import type { Journal as ApiJournal } from "@/lib/api";

type Props = {
  journals: ApiJournal[];
  loading: boolean;
};

function truncate(str: string, len: number): string {
  if (!str) return "";
  const clean = str.replace(/<[^>]+>/g, "").trim();
  if (clean.length <= len) return clean;
  return clean.slice(0, len).trimEnd() + "…";
}

export default function TopTopics({ journals, loading }: Props) {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-white/20 bg-black/30 shadow-lg backdrop-blur-md">
      {/* HEADER */}
      <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-2.5">
        <h2 className="text-sm font-bold tracking-tight text-white">
          Topik Populer
        </h2>
        <Link
          href="/search"
          className="text-[10px] font-medium text-gray-300 hover:text-white"
        >
          View all →
        </Link>
      </div>

      {/* LIST */}
      <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]">
        {loading && (
          <div className="flex justify-center py-8">
            <Loader2 size={16} className="animate-spin text-gray-400" />
          </div>
        )}

        {!loading && journals.length === 0 && (
          <div className="py-8 text-center">
            <p className="text-[11px] text-gray-400">Belum ada jurnal</p>
          </div>
        )}

        {!loading && journals.length > 0 && (
          <ul className="divide-y divide-white/10">
            {journals.slice(0, 6).map((j) => {
              const authors = j.authors?.length
                ? j.authors[0] + (j.authors.length > 1 ? ", dkk." : "")
                : "Tanpa penulis";

              return (
                <li key={j.id}>
                  <Link
                    href={`/jurnal/${encodeURIComponent(j.id)}`}
                    onClick={() => {
                      try {
                        sessionStorage.setItem(`journal_${j.id}`, JSON.stringify(j));
                      } catch {}
                    }}
                    className="flex items-start gap-2.5 px-4 py-2.5 transition-colors hover:bg-white/5"
                  >
                    <Image
                      src="/images/crossref.png"
                      alt="Crossref"
                      width={14}
                      height={14}
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 object-contain opacity-50 dark:invert"
                    />

                    <div className="min-w-0 flex-1">
                      <h3 className="line-clamp-1 text-[12px] font-bold leading-snug tracking-tight text-gray-100">
                        {truncate(j.title, 90)}
                      </h3>
                      <p className="mt-0.5 truncate text-[10px] text-gray-400">
                        {authors}
                        {j.year ? ` · ${j.year}` : ""}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}