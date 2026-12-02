"use client";

import { useEffect, useState } from "react";
import {
  X,
  ExternalLink,
  RefreshCw,
  FileText,
  Presentation,
  Pencil,
} from "lucide-react";
import type { Note } from "@/lib/notebook";

type Props = {
  note: Note;
  onClose: () => void;
};

function getEmbedUrl(note: Note): string {
  if (note.type === "ppt") {
    return `https://docs.google.com/presentation/d/${note.id}/embed?start=false&loop=false&delayms=3000`;
  }
  return `https://docs.google.com/document/d/${note.id}/preview`;
}

function getEditUrl(note: Note): string {
  if (note.type === "ppt") {
    return `https://docs.google.com/presentation/d/${note.id}/edit`;
  }
  return `https://docs.google.com/document/d/${note.id}/edit`;
}

export default function GoogleEmbedPanel({ note, onClose }: Props) {
  const [key, setKey] = useState(0);
  const [loading, setLoading] = useState(true);

  const isPpt = note.type === "ppt";
  const editUrl = getEditUrl(note);

  /* Lock body scroll selama overlay buka */
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  /* ESC untuk close */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-[#0a0a0a]"
      style={{ left: 240 /* samakan dengan lebar sidebar */ }}
    >
      {/* ═══════════ HEADER ═══════════ */}
      <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-[#0a0a0a] px-5 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/5 text-white">
            {isPpt ? <Presentation size={18} /> : <FileText size={18} />}
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-white">
              {note.title}
            </h2>
            <p className="text-[10px] text-gray-500">
              {isPpt ? "Google Slides" : "Google Docs"} · Preview
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={() => {
              setKey((k) => k + 1);
              setLoading(true);
            }}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-xs font-medium text-gray-300 transition hover:bg-white/5 hover:text-white"
          >
            <RefreshCw size={13} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <a
            href={editUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-9 items-center gap-1.5 rounded-lg bg-white px-4 text-xs font-semibold text-black transition hover:bg-gray-200"
          >
            <Pencil size={13} />
            Edit di Google {isPpt ? "Slides" : "Docs"}
            <ExternalLink size={11} />
          </a>

          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Tutup (Esc)"
            title="Tutup (Esc)"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* ═══════════ IFRAME FULL — dark frame ═══════════ */}
      <div className="relative min-h-0 flex-1 bg-[#0a0a0a] p-4 md:p-6">
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#0a0a0a]">
            <div className="flex flex-col items-center gap-3">
              <RefreshCw size={22} className="animate-spin text-gray-500" />
              <p className="text-xs text-gray-500">Memuat preview…</p>
            </div>
          </div>
        )}

        {/* Frame gelap di sekeliling "halaman" putih */}
        <div className="relative h-full w-full overflow-hidden rounded-xl border border-white/10 bg-white shadow-2xl">
          <iframe
            key={key}
            src={getEmbedUrl(note)}
            className="h-full w-full border-0"
            onLoad={() => setLoading(false)}
            allow="fullscreen"
            allowFullScreen
            title={note.title}
          />
        </div>
      </div>
      {/* ═══════════ FOOTER ═══════════ */}
      <div className="shrink-0 border-t border-white/10 bg-[#0a0a0a] px-5 py-2">
        <p className="text-[10px] text-gray-500">
          Preview read-only · Untuk mengedit, klik{" "}
          <span className="font-medium text-gray-300">
            Edit di Google {isPpt ? "Slides" : "Docs"}
          </span>{" "}
          (akan membuka tab baru) · Tekan{" "}
          <kbd className="rounded border border-white/10 bg-white/5 px-1 text-[9px]">
            Esc
          </kbd>{" "}
          untuk menutup
        </p>
      </div>
    </div>
  );
}
