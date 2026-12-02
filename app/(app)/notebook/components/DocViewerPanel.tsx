"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  X,
  Edit3,
  Eye,
  Save,
  Loader2,
  Download,
  FileText,
  Clock,
  Hash,
  Flag,
  Trees,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Presentation,
  BookOpen,
  Layers,
} from "lucide-react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import type { Note } from "@/lib/notebook";

type Props = {
  note: Note;
  allNotes: Note[];
  linkedMap: Record<string, string[]>;
  onClose: () => void;
  onSave: (noteId: string, content: string, title: string) => Promise<void>;
  onOpenNote: (note: Note) => void;
};

/* ============================================================
   HELPERS
   ============================================================ */
function stripHtml(html: string): string {
  if (typeof window === "undefined") return html.replace(/<[^>]+>/g, " ");
  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  return tmp.textContent || "";
}

function decodeHtml(str: string): string {
  if (!str) return str;
  if (typeof window === "undefined") return str;
  const txt = document.createElement("textarea");
  txt.innerHTML = str;
  return txt.value;
}

function extractFolderTags(title: string): string[] {
  const parts = (title || "").split("/").filter(Boolean);
  if (parts.length <= 1) return [];
  return parts.slice(0, -1);
}

function getDisplayTitle(title: string): string {
  const parts = (title || "").split("/").filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : title;
}

/* ============================================================
   PANEL
   ============================================================ */
export default function DocViewerPanel({
  note,
  allNotes,
  linkedMap,
  onClose,
  onSave,
  onOpenNote,
}: Props) {
  const [mode, setMode] = useState<"view" | "edit">("view");
  const [title, setTitle] = useState(decodeHtml(note.title));
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [fontScale, setFontScale] = useState(1);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Underline,
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      Link.configure({ openOnClick: false, autolink: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    content: note.content || "<p></p>",
    editable: false,
    immediatelyRender: false,
    editorProps: {
      attributes: { class: "focus:outline-none" },
    },
    onUpdate: () => setDirty(true),
  });

  /* Sync editable */
  useEffect(() => {
    if (!editor) return;
    editor.setEditable(mode === "edit");
  }, [editor, mode]);

  /* Sync note change */
  useEffect(() => {
    if (!editor) return;
    if (editor.getHTML() !== note.content) {
      editor.commands.setContent(note.content || "<p></p>", {
        emitUpdate: false,
      });
      setDirty(false);
    }
    setTitle(decodeHtml(note.title));
    setMode("view");
  }, [note.id, editor, note.content, note.title]);

  /* Esc to close */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (dirty && !confirm("Ada perubahan belum disimpan. Tutup?")) return;
        onClose();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [dirty, onClose]);

  /* Word count & reading time */
  const { words, readingMin } = useMemo(() => {
    const text = stripHtml(note.content || "");
    const w = text.trim().split(/\s+/).filter(Boolean).length;
    return { words: w, readingMin: Math.max(1, Math.ceil(w / 200)) };
  }, [note.content]);

  /* Tags */
  const tags = useMemo(() => extractFolderTags(note.title), [note.title]);

  /* Related notes */
  const relatedNotes = useMemo(() => {
    const linkedIds = linkedMap[note.id] || [];
    if (linkedIds.length > 0) {
      return allNotes.filter((n) => linkedIds.includes(n.id)).slice(0, 5);
    }
    /* Fallback: notes di folder yang sama */
    const myFolder = extractFolderTags(note.title).join("/");
    if (!myFolder) return [];
    return allNotes
      .filter(
        (n) =>
          n.id !== note.id &&
          extractFolderTags(n.title).join("/") === myFolder
      )
      .slice(0, 5);
  }, [note.id, note.title, linkedMap, allNotes]);

  /* Prev / Next navigation antar related */
  const currentRelatedIdx = relatedNotes.findIndex((n) => n.id === note.id);
  const goToPrev = () => {
    if (relatedNotes.length === 0) return;
    const idx = currentRelatedIdx === -1 ? 0 : currentRelatedIdx;
    const prev = (idx - 1 + relatedNotes.length) % relatedNotes.length;
    onOpenNote(relatedNotes[prev]);
  };
  const goToNext = () => {
    if (relatedNotes.length === 0) return;
    const idx = currentRelatedIdx === -1 ? 0 : currentRelatedIdx;
    const next = (idx + 1) % relatedNotes.length;
    onOpenNote(relatedNotes[next]);
  };

  /* Save */
  const handleSave = useCallback(async () => {
    if (!editor) return;
    setSaving(true);
    try {
      await onSave(note.id, editor.getHTML(), title);
      setDirty(false);
      setMode("view");
    } catch (err) {
      console.error("[DocViewer] save error:", err);
      alert("Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }, [editor, note.id, title, onSave]);

  /* Export */
  const handleExportDocx = useCallback(async () => {
    if (!editor) return;
    try {
      const html = editor.getHTML();
      const htmlSource = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title>
<style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.5;}h1{font-size:20pt;}h2{font-size:16pt;}h3{font-size:13pt;}p{margin:0 0 8pt;}</style>
</head><body>${html}</body></html>`;
      const { asBlob } = await import("docx-ts");
      const { saveAs } = await import("file-saver");
      const blob = await asBlob({
        htmlSource,
        options: {
          orientation: "portrait",
          margins: { top: 1440, bottom: 1440, left: 1440, right: 1440 },
        },
      });
      saveAs(blob as Blob, `${title || "document"}.docx`);
    } catch (err) {
      console.error("[DocViewer] export error:", err);
      alert("Gagal export DOCX");
    }
  }, [editor, title]);

  const handleClose = () => {
    if (dirty && !confirm("Ada perubahan yang belum disimpan. Tutup?")) return;
    onClose();
  };

  /* ============================================================
     READER MODE
     ============================================================ */
  if (mode === "view") {
    const isPpt = note.type === "ppt";

    return (
      <div
        className="relative mt-4 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
        data-embed-panel
      >
        {/* Top Bar */}
        <div className="flex shrink-0 items-center justify-between border-b border-gray-100 bg-white px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-white">
              {isPpt ? <Presentation size={15} /> : <FileText size={15} />}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-gray-900">
                {getDisplayTitle(note.title)}
              </p>
              <p className="text-[10px] text-gray-500">
                {isPpt ? "Presentasi" : "Dokumen"} ·{" "}
                {words.toLocaleString()} kata · {readingMin} menit baca
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMode("edit")}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 text-[11px] font-medium text-gray-700 transition hover:bg-gray-50"
            >
              <Edit3 size={12} />
              <span className="hidden sm:inline">Edit</span>
            </button>

            <button
              type="button"
              onClick={handleExportDocx}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 text-[11px] font-medium text-gray-700 transition hover:bg-gray-50"
            >
              <Download size={12} />
              <span className="hidden sm:inline">DOCX</span>
            </button>

            <button
              type="button"
              onClick={handleClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
              aria-label="Tutup"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Body — 3 kolom */}
        <div className="relative flex max-h-[calc(100vh-12rem)] min-h-[500px] overflow-hidden">
          {/* ─── LEFT SIDEBAR ─── */}
          <aside className="hidden w-[240px] shrink-0 flex-col overflow-y-auto border-r border-gray-100 bg-gray-50/50 px-4 py-6 lg:flex [scrollbar-width:thin]">
            {/* Word Count */}
            <div className="mb-5">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                Word Count
              </p>
              <p className="font-reader text-2xl font-semibold text-gray-900">
                {words.toLocaleString()}
              </p>
              <p className="mt-0.5 text-[10px] text-gray-500">
                {readingMin} menit baca
              </p>
            </div>

            {/* Reading Time */}
            <div className="mb-5 flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2">
              <Clock size={12} className="shrink-0 text-gray-400" />
              <span className="text-[11px] font-medium text-gray-700">
                Reading time: {readingMin} min
              </span>
            </div>

            {/* Pills */}
            <div className="mb-5 flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-gray-900 px-2.5 py-1 text-[10px] font-semibold text-white">
                Plot
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2.5 py-1 text-[10px] font-medium text-gray-700">
                <Hash size={9} />
                Cogs
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2.5 py-1 text-[10px] font-medium text-gray-700">
                T
              </span>
            </div>

            {/* Palms / categories */}
            <div className="mb-5">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                Palms
              </p>
              <ul className="space-y-1.5">
                <li className="flex items-center gap-2 text-[12px] text-gray-700">
                  <Flag size={11} className="shrink-0 text-gray-400" />
                  Romantic
                </li>
                <li className="flex items-center gap-2 text-[12px] text-gray-700">
                  <Sparkles size={11} className="shrink-0 text-gray-400" />
                  Drama
                </li>
                <li className="flex items-center gap-2 text-[12px] text-gray-700">
                  <Trees size={11} className="shrink-0 text-gray-400" />
                  Mature
                </li>
              </ul>
            </div>

            {/* Topped For Tags */}
            {tags.length > 0 && (
              <div className="mb-5">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                  Topped For Tags
                </p>
                <div className="flex flex-col gap-1.5">
                  {tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-left text-[11px] font-medium text-gray-700 transition hover:border-gray-300 hover:bg-gray-50"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Related Stories */}
            {relatedNotes.length > 0 && (
              <div className="mt-auto">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                  Related Stories
                </p>
                <div className="flex flex-col gap-1">
                  {relatedNotes.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => onOpenNote(n)}
                      className="w-full truncate rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-left text-[11px] font-medium text-gray-700 transition hover:border-gray-300 hover:bg-gray-50"
                    >
                      {getDisplayTitle(decodeHtml(n.title))}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>

          {/* ─── CENTER — ARTICLE ─── */}
          <main
            className="flex-1 overflow-y-auto px-6 py-8 sm:px-10 sm:py-12 [scrollbar-width:thin]"
            style={{ fontSize: `${fontScale}rem` }}
          >
            <div className="mx-auto max-w-[680px]">
              {/* Badge */}
              <div className="mb-6 flex justify-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500 px-4 py-1.5 text-[11px] font-semibold text-white shadow-sm">
                  18+ Content — Adults Only
                </span>
              </div>

              {/* Title */}
              <h1 className="font-reader mb-3 text-center text-3xl font-bold leading-tight tracking-tight text-gray-900 sm:text-4xl">
                {getDisplayTitle(title)}
              </h1>

              {/* Author / meta */}
              <p className="font-reader mb-2 text-center text-base italic text-gray-600">
                by {note.user_id?.slice(0, 8) || "Anonymous"}
              </p>

              {/* Published */}
              <p className="mb-8 text-center text-[11px] font-medium uppercase tracking-wider text-gray-400">
                Published:{" "}
                {new Date(note.created_at).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>

              {/* Divider */}
              <div className="mb-8 flex items-center justify-center">
                <span className="h-px w-16 bg-gray-200" />
              </div>

              {/* Content with drop cap */}
              <div
                className="reader-content reader-dropcap font-reader"
                dangerouslySetInnerHTML={{ __html: note.content || "" }}
              />

              {/* Footer action */}
              <div className="mt-12 flex items-center justify-center gap-3 border-t border-gray-100 pt-6">
                <button
                  type="button"
                  onClick={() => setMode("edit")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-gray-900 px-4 py-2 text-[11px] font-semibold text-white transition hover:bg-gray-800"
                >
                  <Edit3 size={12} />
                  Edit dokumen ini
                </button>
              </div>
            </div>
          </main>

          {/* ─── RIGHT SIDEBAR (opsional, kalau layar lebar) ─── */}
          <aside className="hidden w-[260px] shrink-0 flex-col overflow-y-auto border-l border-gray-100 bg-gray-50/50 px-4 py-6 xl:flex [scrollbar-width:thin]">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
              Info
            </p>
            <div className="mb-4 rounded-lg border border-gray-200 bg-white p-3">
              <p className="mb-1 flex items-center gap-1.5 text-[10px] font-medium text-gray-500">
                <BookOpen size={10} />
                Tipe
              </p>
              <p className="text-[12px] font-semibold text-gray-900">
                {note.type === "ppt" ? "Presentasi" : "Dokumen"}
              </p>
            </div>
            <div className="mb-4 rounded-lg border border-gray-200 bg-white p-3">
              <p className="mb-1 flex items-center gap-1.5 text-[10px] font-medium text-gray-500">
                <Layers size={10} />
                Path
              </p>
              <p className="break-all text-[11px] font-medium text-gray-700">
                {decodeHtml(note.title) || "—"}
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 bg-white p-3">
              <p className="mb-1 flex items-center gap-1.5 text-[10px] font-medium text-gray-500">
                <Clock size={10} />
                Terakhir diubah
              </p>
              <p className="text-[11px] font-medium text-gray-700">
                {new Date(note.updated_at).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
          </aside>
        </div>

        {/* ─── FLOATING BOTTOM NAV ─── */}
        <div className="pointer-events-none absolute bottom-4 left-1/2 z-20 -translate-x-1/2">
          <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-gray-200 bg-white/95 px-2 py-1.5 shadow-lg backdrop-blur-sm">
            <button
              type="button"
              onClick={goToPrev}
              disabled={relatedNotes.length === 0}
              className="flex h-7 w-7 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 disabled:opacity-30"
              aria-label="Sebelumnya"
            >
              <ChevronLeft size={14} />
            </button>

            <span className="px-2 text-[11px] font-medium text-gray-500">
              {relatedNotes.length > 0
                ? `${currentRelatedIdx + 1 || "•"} / ${relatedNotes.length}`
                : "1 note"}
            </span>

            <div className="mx-1 h-4 w-px bg-gray-200" />

            <button
              type="button"
              onClick={() => setFontScale((s) => Math.max(0.85, s - 0.1))}
              className="flex h-7 w-7 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
              aria-label="Perkecil font"
            >
              <ZoomOut size={12} />
            </button>
            <button
              type="button"
              onClick={() => setFontScale((s) => Math.min(1.4, s + 0.1))}
              className="flex h-7 w-7 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
              aria-label="Perbesar font"
            >
              <ZoomIn size={12} />
            </button>

            <div className="mx-1 h-4 w-px bg-gray-200" />

            <button
              type="button"
              onClick={goToNext}
              disabled={relatedNotes.length === 0}
              className="flex h-7 w-7 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 disabled:opacity-30"
              aria-label="Berikutnya"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ============================================================
     EDIT MODE
     ============================================================ */
  if (!editor) return null;

  return (
    <div
      className="mt-4 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
      data-embed-panel
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-gray-100 bg-gray-50 px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-white">
            {note.type === "ppt" ? <Presentation size={15} /> : <FileText size={15} />}
          </div>
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setDirty(true);
            }}
            className="min-w-0 flex-1 truncate bg-transparent text-sm font-bold text-gray-900 focus:outline-none"
            placeholder="Judul dokumen..."
          />
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMode("view")}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 text-[11px] font-medium text-gray-700 transition hover:bg-gray-50"
          >
            <Eye size={12} />
            <span className="hidden sm:inline">Lihat</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !dirty}
            className="flex h-8 items-center gap-1.5 rounded-lg bg-gray-900 px-3 text-[11px] font-semibold text-white transition hover:bg-gray-800 disabled:opacity-40"
          >
            {saving ? (
              <>
                <Loader2 size={12} className="animate-spin" />
                <span className="hidden sm:inline">Menyimpan...</span>
              </>
            ) : (
              <>
                <Save size={12} />
                <span className="hidden sm:inline">Simpan</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
            aria-label="Tutup"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="max-h-[600px] overflow-y-auto bg-white px-6 py-6 sm:px-10 sm:py-8 [scrollbar-width:thin]">
        <div className="mx-auto max-w-3xl">
          <EditorContent
            editor={editor}
            className="reader-content font-reader focus:outline-none"
          />
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-gray-100 bg-gray-50 px-4 py-2">
        <p className="text-[10px] text-gray-500">
          {words.toLocaleString()} kata · {readingMin} menit baca
        </p>
        <p className="text-[10px] text-gray-500">
          Ctrl+S untuk simpan · Esc untuk tutup
        </p>
      </div>
    </div>
  );
}