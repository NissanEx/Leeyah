"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import {
  ChevronDown,
  ChevronUp,
  FileText,
  X,
  BookOpen,
  Layers,
  Maximize2,
  Minimize2,
} from "lucide-react";
import type { Note } from "@/lib/notebook";
import ReaderLineIndicator from "./ReaderLineIndicator";
// ✅ tanpa kurung kurawal

type PlacedNode = {
  id: string;
  x: number;
  y: number;
};

type Props = {
  placedNodes: Note[];
  linkedMap: Record<string, string[]>;
  onSelectNote: (note: Note) => void;
  onOpenNote: (note: Note) => void;
};

type NoteGroup = {
  id: string;
  notes: Note[];
  label: string;
  pages: number;
};

export default function NoteBookPanel({
  placedNodes,
  linkedMap,
  onSelectNote,
  onOpenNote,
}: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [activeBook, setActiveBook] = useState<NoteGroup | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const readerContentRef = useRef<HTMLDivElement>(null);

  /* ============================================================
     ESC → keluar fullscreen / tutup buku
     ============================================================ */
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (isFullscreen) {
        setIsFullscreen(false);
      } else if (activeBook) {
        setActiveBook(null);
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isFullscreen, activeBook]);

  /* Reset fullscreen ketika reader ditutup */
  useEffect(() => {
    if (!activeBook) setIsFullscreen(false);
  }, [activeBook]);

  /* Lock scroll body ketika fullscreen */
  useEffect(() => {
    if (!isFullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isFullscreen]);

  /* ============================================================
     GROUP NOTES (union-find)
     ============================================================ */
  const books = useMemo<NoteGroup[]>(() => {
    if (placedNodes.length === 0) return [];

    const parent: Record<string, string> = {};
    placedNodes.forEach((n) => (parent[n.id] = n.id));

    const find = (id: string): string => {
      if (parent[id] !== id) parent[id] = find(parent[id]);
      return parent[id];
    };
    const union = (a: string, b: string) => {
      const ra = find(a);
      const rb = find(b);
      if (ra !== rb) parent[ra] = rb;
    };

    Object.entries(linkedMap).forEach(([fromId, toIds]) => {
      if (!parent[fromId]) return;
      toIds.forEach((toId) => {
        if (!parent[toId]) return;
        union(fromId, toId);
      });
    });

    const groupMap: Record<string, Note[]> = {};
    placedNodes.forEach((n) => {
      const root = find(n.id);
      if (!groupMap[root]) groupMap[root] = [];
      groupMap[root].push(n);
    });

    const result: NoteGroup[] = [];
    let index = 1;
    Object.entries(groupMap).forEach(([root, notes]) => {
      const hasLinks = notes.some((n) => (linkedMap[n.id] || []).length > 0);
      if (notes.length === 1 && !hasLinks) return;

      notes.sort(
        (a, b) =>
          new Date(a.updated_at).getTime() -
          new Date(b.updated_at).getTime()
      );

      result.push({
        id: root,
        notes,
        label: `Buku ${index++}`,
        pages: notes.length,
      });
    });

    result.sort((a, b) => b.pages - a.pages);
    return result;
  }, [placedNodes, linkedMap]);

  /* ============================================================
     FULLSCREEN READER
     ============================================================ */
  if (activeBook && isFullscreen) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col bg-white">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-gray-100 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-black text-white">
              <BookOpen size={15} />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">
                {activeBook.label}
              </p>
              <p className="text-[10px] text-gray-500">
                {activeBook.pages} halaman
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsFullscreen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-900"
              title="Keluar fullscreen (Esc)"
              aria-label="Keluar fullscreen"
            >
              <Minimize2 size={15} />
            </button>
            <button
              onClick={() => setActiveBook(null)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-900"
              title="Tutup"
              aria-label="Tutup"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Body — 2 kolom di desktop */}
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/* TOC */}
          <aside className="shrink-0 border-b border-gray-100 bg-gray-50 md:w-72 md:border-b-0 md:border-r md:overflow-y-auto">
            <div className="px-4 py-3 md:px-5 md:py-4">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                Daftar Isi
              </p>
              <div className="flex flex-col gap-1">
                {activeBook.notes.map((n, i) => (
                  <button
                    key={n.id}
                    onClick={() => onSelectNote(n)}
                    className="flex items-center gap-2 rounded-lg bg-white px-2.5 py-2 text-left text-xs transition-colors hover:bg-gray-900 hover:text-white"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-gray-100 text-[10px] font-bold text-gray-700">
                      {i + 1}
                    </span>
                    <span className="truncate font-medium">
                      {n.title || "Tanpa judul"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Content + Line Indicator */}
          <div className="relative flex-1 overflow-hidden bg-white">
            {/* Line indicator */}
            <div
              className="absolute bottom-4 left-2 top-4 z-20 w-8"
              data-no-print
            >
              <ReaderLineIndicator contentRef={readerContentRef} />
            </div>

            <div
              ref={readerContentRef}
              className="h-full overflow-y-auto px-5 py-5 pl-10 [scrollbar-width:thin] sm:px-8 sm:pl-12 sm:py-6 lg:px-12 lg:pl-14 lg:py-8"
            >
              <div className="mx-auto max-w-3xl">
                {activeBook.notes.map((note, idx) => (
                  <div key={note.id} className="mb-10 last:mb-0">
                    <div className="mb-4 flex items-center gap-2.5 border-b border-gray-100 pb-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-black text-[11px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <h3 className="flex-1 text-base font-bold text-gray-900">
                        {note.title || "Tanpa judul"}
                      </h3>
                      <button
                        onClick={() => onOpenNote(note)}
                        className="flex h-7 items-center gap-1 rounded-md bg-gray-100 px-2.5 text-[10px] font-medium text-gray-600 transition-colors hover:bg-black hover:text-white"
                      >
                        <FileText size={11} />
                        Buka
                      </button>
                    </div>

                    <div
                      className="prose prose-sm max-w-none text-sm leading-relaxed text-gray-700 [&_h1]:text-xl [&_h2]:text-lg [&_h3]:text-base [&_img]:max-w-full [&_img]:rounded-md [&_p]:mb-3 [&_ul]:ml-5 [&_ul]:list-disc [&_ol]:ml-5 [&_ol]:list-decimal"
                      dangerouslySetInnerHTML={{
                        __html:
                          note.content ||
                          "<p class='italic text-gray-400'>Belum ada isi...</p>",
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-gray-100 bg-gray-50 px-4 py-2.5 sm:px-6">
          <p className="text-center text-[10px] text-gray-500">
            Gabungan {activeBook.pages} catatan ·{" "}
            {new Date(activeBook.notes[0].updated_at).toLocaleDateString(
              "id-ID",
              {
                day: "numeric",
                month: "long",
                year: "numeric",
              }
            )}
          </p>
        </div>
      </div>
    );
  }

  /* ============================================================
     PANEL READER (default)
     ============================================================ */
  if (activeBook) {
    return (
      <div className="pointer-events-auto absolute right-4 top-4 z-20 w-[360px] max-w-[calc(100vw-2rem)]">
        <div className="flex max-h-[calc(100vh-10rem)] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl">
          {/* Reader Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-gray-100 bg-white px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-black text-white">
                <BookOpen size={14} />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900">
                  {activeBook.label}
                </p>
                <p className="text-[10px] text-gray-500">
                  {activeBook.pages} halaman
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsFullscreen(true)}
                className="flex h-7 w-7 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-900"
                title="Fullscreen"
                aria-label="Fullscreen"
              >
                <Maximize2 size={13} />
              </button>
              <button
                onClick={() => setActiveBook(null)}
                className="flex h-7 w-7 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-900"
                title="Tutup"
                aria-label="Tutup"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* TOC */}
          <div className="shrink-0 border-b border-gray-100 bg-gray-50 px-4 py-2">
            <p className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-gray-400">
              Daftar Isi
            </p>
            <div className="flex max-h-32 flex-col gap-0.5 overflow-y-auto [scrollbar-width:thin]">
              {activeBook.notes.map((n, i) => (
                <button
                  key={n.id}
                  onClick={() => onSelectNote(n)}
                  className="flex items-center gap-2 rounded-md px-2 py-1 text-left text-[10px] transition-colors hover:bg-white"
                >
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-white text-[9px] font-bold text-gray-600 ring-1 ring-gray-200">
                    {i + 1}
                  </span>
                  <span className="truncate font-medium text-gray-700">
                    {n.title || "Tanpa judul"}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Merged Content + Line Indicator */}
          <div className="relative flex-1 overflow-hidden bg-white">
            {/* Line indicator */}
            <div
              className="absolute bottom-3 left-1.5 top-3 z-20 w-6"
              data-no-print
            >
              <ReaderLineIndicator contentRef={readerContentRef} />
            </div>

            <div
              ref={readerContentRef}
              className="h-full overflow-y-auto px-5 py-4 pl-8 [scrollbar-width:thin]"
            >
              {activeBook.notes.map((note, idx) => (
                <div key={note.id} className="mb-6 last:mb-0">
                  <div className="mb-3 flex items-center gap-2 border-b border-gray-100 pb-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-black text-[10px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <h3 className="flex-1 text-sm font-bold text-gray-900">
                      {note.title || "Tanpa judul"}
                    </h3>
                    <button
                      onClick={() => onOpenNote(note)}
                      className="flex h-6 items-center gap-1 rounded-md bg-gray-100 px-2 text-[9px] font-medium text-gray-600 transition-colors hover:bg-black hover:text-white"
                    >
                      Buka
                    </button>
                  </div>

                  <div
                    className="prose prose-sm max-w-none text-xs leading-relaxed text-gray-700 [&_h1]:text-base [&_h2]:text-sm [&_h3]:text-xs [&_img]:max-w-full [&_img]:rounded-md [&_p]:mb-2 [&_ul]:ml-4 [&_ul]:list-disc [&_ol]:ml-4 [&_ol]:list-decimal"
                    dangerouslySetInnerHTML={{
                      __html:
                        note.content ||
                        "<p class='italic text-gray-400'>Belum ada isi...</p>",
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="shrink-0 border-t border-gray-100 bg-gray-50 px-4 py-2.5">
            <p className="text-center text-[10px] text-gray-500">
              Gabungan {activeBook.pages} catatan ·{" "}
              {new Date(activeBook.notes[0].updated_at).toLocaleDateString(
                "id-ID",
                {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                }
              )}
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* ============================================================
     DEFAULT VIEW — daftar buku
     ============================================================ */
  if (placedNodes.length === 0) return null;

  return (
    <div className="pointer-events-auto absolute right-4 top-4 z-20 w-[280px]">
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white/95 shadow-xl backdrop-blur-md">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 bg-white px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-black text-white">
              <Layers size={13} />
            </div>
            <div>
              <p className="text-[11px] font-bold text-gray-900">
                Koleksi Buku
              </p>
              <p className="text-[9px] text-gray-500">
                {books.length} buku · {placedNodes.length} catatan
              </p>
            </div>
          </div>
          <button
            onClick={() => setCollapsed((v) => !v)}
            className="flex h-6 w-6 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-900"
          >
            {collapsed ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
          </button>
        </div>

        {/* Body */}
        {!collapsed && (
          <div className="max-h-[400px] overflow-y-auto [scrollbar-width:thin]">
            {books.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-gray-100">
                  <BookOpen size={16} className="text-gray-300" />
                </div>
                <p className="text-[11px] font-medium text-gray-700">
                  Belum ada buku
                </p>
                <p className="mt-0.5 text-[10px] leading-relaxed text-gray-500">
                  Hubungkan catatan dengan benang
                  <br />
                  untuk membentuk buku otomatis
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {books.map((book) => (
                  <button
                    key={book.id}
                    onClick={() => setActiveBook(book)}
                    className="group flex w-full items-center gap-2.5 px-3.5 py-3 text-left transition-colors hover:bg-gray-50"
                  >
                    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-gray-900 to-gray-600 text-white shadow-sm">
                      <BookOpen size={15} />
                      <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-white text-[8px] font-bold text-black ring-1 ring-gray-200">
                        {book.pages}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-semibold text-gray-900">
                        {book.label}
                      </p>
                      <p className="truncate text-[9px] text-gray-500">
                        {book.notes
                          .map((n) => n.title || "Tanpa judul")
                          .slice(0, 2)
                          .join(" · ")}
                        {book.notes.length > 2 &&
                          ` +${book.notes.length - 2}`}
                      </p>
                    </div>
                    <ChevronDown
                      size={12}
                      className="shrink-0 -rotate-90 text-gray-400 transition-transform group-hover:text-gray-700"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}