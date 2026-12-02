"use client";

import { useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft, ArrowUpRight } from "lucide-react";
import { ARTICLES, buildDefaultArticle } from "../../_articles";

export default function ArticleDetailPage() {
  const params = useParams<{ categoryId: string; articleId: string }>();
  const router = useRouter();
  const articleId = params?.articleId;

  const article = useMemo(() => {
    if (!articleId) return null;
    return ARTICLES[articleId] ?? buildDefaultArticle("Detail Artikel");
  }, [articleId]);

  if (!article) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0a0a0a] text-white">
        <p className="text-[13px] text-red-300">Artikel tidak ditemukan</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#0a0a0a] text-white">
      <div className="min-h-0 w-full flex-1 overflow-y-auto [scrollbar-width:thin]">
        <div className="mx-auto max-w-3xl px-8 py-10">
          <button
            onClick={() => router.push("/support")}
            className="mb-8 inline-flex items-center gap-1.5 text-[12.5px] text-gray-500 transition-colors hover:text-white"
          >
            <ChevronLeft size={14} />
            Back to Help Center
          </button>

          <div className="mb-10 border-b border-white/5 pb-8">
            <h1 className="text-[32px] font-bold leading-tight tracking-tight text-white">
              {article.title}
            </h1>
            <p className="mt-3 max-w-2xl text-[13.5px] leading-[1.7] text-gray-400">
              {article.description}
            </p>
          </div>

          <div className="space-y-8">
            {article.steps.map((step, i) => (
              <div key={i} className="group relative">
                <div className="flex gap-5">
                  <div className="flex w-10 shrink-0 justify-end pt-0.5">
                    <span className="text-[11px] font-semibold tabular-nums text-gray-600">
                      {step.number}
                    </span>
                  </div>
                  <div className="w-px shrink-0 bg-white/10 transition-colors group-hover:bg-white/25" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-[14.5px] font-bold leading-snug text-white">
                        {step.title}
                      </h3>
                      <button
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-gray-600 opacity-0 transition-all hover:bg-white/10 hover:text-white group-hover:opacity-100"
                        aria-label="Expand"
                      >
                        <ArrowUpRight size={13} />
                      </button>
                    </div>
                    <p className="mt-2 text-[13px] leading-[1.7] text-gray-400">
                      {step.body}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-16 border-t border-white/5 pt-8">
            <p className="text-[12.5px] text-gray-500">
              Masih ada pertanyaan?{" "}
              <button
                onClick={() => router.push("/support")}
                className="font-medium text-white hover:underline"
              >
                Kembali ke Help Center
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}