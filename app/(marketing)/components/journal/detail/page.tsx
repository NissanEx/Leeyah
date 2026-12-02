"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Bookmark, Download, ExternalLink } from "lucide-react";

export default function JournalDetailPage() {
  const params = useParams();
  const id = params?.id as string;

  return (
    <div className="min-h-screen bg-[#0a1128] px-4 py-20 text-gray-300 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-gray-400 transition-colors hover:text-white"
        >
          <ArrowLeft size={16} />
          Kembali
        </Link>

        <div className="rounded-2xl border border-gray-800 bg-[#111827] p-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#1e88e5]">
            Detail Jurnal
          </p>
          <h1 className="mb-4 text-2xl font-bold leading-tight text-white sm:text-3xl">
            Judul Jurnal #{id}
          </h1>
          <p className="mb-6 text-sm text-gray-500">
            Data detail jurnal akan dimuat dari API.
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="flex items-center gap-2 rounded-md bg-[#1e88e5] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-600"
            >
              <Bookmark size={14} />
              Simpan ke Notebook
            </button>
            <button
              type="button"
              className="flex items-center gap-2 rounded-md border border-gray-700 px-5 py-2.5 text-sm font-medium text-gray-200 transition-colors hover:border-gray-500"
            >
              <Download size={14} />
              PDF
            </button>
            <button
              type="button"
              className="flex items-center gap-2 rounded-md border border-gray-700 px-5 py-2.5 text-sm font-medium text-gray-200 transition-colors hover:border-gray-500"
            >
              <ExternalLink size={14} />
              Sumber
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}