"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2, AlertCircle } from "lucide-react";

import "./docs.css";
import "katex/dist/katex.min.css";

import DocsPaper from "./components/DocsPaper";
import DocsToolbar from "./components/DocsToolbar";
import ChatPanel from "./components/ChatPanel";
import { useDocsEditor } from "./hooks/useDocsEditor";
import { useDocsNote } from "./hooks/useDocsNote";
import { exportDocx } from "./lib/exportDocx";
import { exportPdf } from "./lib/exportPdf"; // 👈 Tambahkan import ini
import { getNote } from "@/lib/notebook";

export default function DocsPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  /* ─── mode & dirty ─── */
  const [mode, setMode] = useState<"view" | "edit">("edit");
  const [dirty, setDirty] = useState(false);

  /* ─── state gambar ─── */
  const [drawMode, setDrawMode] = useState(false);
  const [drawColor, setDrawColor] = useState("#ef4444");
  const [drawSize, setDrawSize] = useState(4);
  const [drawEraser, setDrawEraser] = useState(false);
  const [drawClearKey, setDrawClearKey] = useState(0);
  const [drawUndoKey, setDrawUndoKey] = useState(0);

  /* ─── state chat ─── */
  const [chatOpen, setChatOpen] = useState(false);

  const { note, title, loading, error, saving, save } = useDocsNote(id);
  const editor = useDocsEditor(() => setDirty(true));

  /* ─── Isi editor saat note berhasil dimuat ─── */
  useEffect(() => {
    if (!editor || !note) return;
    editor.commands.setContent(note.content || "<p></p>", {
      emitUpdate: false,
    });
    setDirty(false);
  }, [editor, note?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ─── Sinkron mode edit / lihat ─── */
  useEffect(() => {
    if (editor) editor.setEditable(mode === "edit" && !drawMode);
  }, [editor, mode, drawMode]);

  /* ─── Peringatan sebelum tab ditutup kalau belum disimpan ─── */
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  /* ─── Handlers ─── */
  const handleBack = useCallback(() => {
    if (dirty && !confirm("Ada perubahan belum disimpan. Keluar?")) return;
    router.push("/notebook");
  }, [dirty, router]);

  const handleSave = useCallback(async () => {
    if (!editor) return;
    const ok = await save(editor.getHTML());
    if (ok) setDirty(false);
  }, [editor, save]);

  // 👇 REVISI: Ubah handleExportDocx menjadi handleExport dengan parameter tipe
  const handleExport = useCallback(async (type: "docx" | "pdf") => {
    if (!editor) return;
    try {
      const html = editor.getHTML();
      if (type === "docx") {
        await exportDocx(html, title);
      } else if (type === "pdf") {
        exportPdf(html, title);
      }
    } catch (err) {
      console.error(`[Docs] export ${type} error:`, err);
      alert(`Gagal export ${type.toUpperCase()}`);
    }
  }, [editor, title]);

  const handleToggleMode = useCallback(
    () => setMode((m) => (m === "view" ? "edit" : "view")),
    []
  );

  const handleCopy = useCallback(() => {
    if (editor) navigator.clipboard.writeText(editor.getText());
  }, [editor]);

  const handleAI = useCallback(() => {
    setChatOpen((v) => !v);
  }, []);

  /* ─── Draw handlers ─── */
  const handleToggleDraw = useCallback(() => {
    setDrawMode((v) => {
      if (v) setDrawEraser(false);
      return !v;
    });
  }, []);

  const handleDrawUndo = useCallback(() => {
    setDrawUndoKey((k) => k + 1);
  }, []);

  const handleDrawClear = useCallback(() => {
    if (!confirm("Hapus semua goresan?")) return;
    setDrawClearKey((k) => k + 1);
  }, []);

  const handleDrawExit = useCallback(() => {
    setDrawMode(false);
    setDrawEraser(false);
  }, []);

  /* ─── Reload dokumen setelah AI menerapkan PATCH / EDIT ─── */
  const handleDocumentUpdated = useCallback(async () => {
    if (!editor) return;
    try {
      const fresh = await getNote(id);
      if (fresh) {
        editor.commands.setContent(fresh.content || "<p></p>", {
          emitUpdate: false,
        });
        setDirty(false);
      }
    } catch (err) {
      console.error("[Docs] reload after AI edit error:", err);
    }
  }, [editor, id]);

  /* ─── Context dokumen untuk ChatPanel ─── */
  const handleGetDocumentContext = useCallback(() => {
    if (!editor || editor.isDestroyed) return "";
    try {
      return editor.getText() || "";
    } catch (err) {
      console.error("[Docs] getText error:", err);
      return "";
    }
  }, [editor]);

  const handleGetDocumentHtml = useCallback(() => {
    if (!editor || editor.isDestroyed) return "";
    try {
      return editor.getHTML() || "";
    } catch (err) {
      console.error("[Docs] getHTML error:", err);
      return "";
    }
  }, [editor]);

  /* ─── Keyboard shortcuts ─── */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        if (mode === "edit") handleSave();
      }
      if (e.key === "Escape") {
        if (chatOpen) {
          setChatOpen(false);
          return;
        }
        if (drawMode) {
          setDrawMode(false);
          setDrawEraser(false);
          return;
        }
        if (mode === "edit") setMode("view");
        else handleBack();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handleSave, handleBack, mode, drawMode, chatOpen]);

  /* ─── Loading ─── */
  if (loading) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={28} className="animate-spin text-gray-400" />
          <p className="text-xs text-gray-500">Memuat dokumen...</p>
        </div>
      </div>
    );
  }

  /* ─── Error ─── */
  if (error || !note || !editor) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-white p-8">
        <div className="max-w-md text-center">
          <AlertCircle
            size={48}
            className="mx-auto mb-4 text-gray-300"
            strokeWidth={1.5}
          />
          <h1 className="mb-2 text-lg font-bold text-gray-900">
            Dokumen tidak ditemukan
          </h1>
          <p className="mb-6 text-sm text-gray-500">
            {error || "Dokumen ini mungkin sudah dihapus."}
          </p>
          <button
            onClick={() => router.push("/notebook")}
            className="rounded-full bg-gray-900 px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-gray-800"
          >
            Kembali ke Notebook
          </button>
        </div>
      </div>
    );
  }

  /* ─── Render ─── */
  return (
    <div className="flex h-full min-h-0 w-full overflow-hidden bg-white">
      {/* Sidebar kiri */}
      <DocsToolbar
        editor={editor}
        editable={mode === "edit"}
        saving={saving}
        dirty={dirty}
        onBack={handleBack}
        onToggleMode={handleToggleMode}
        onSave={handleSave}
        onExport={handleExport} // 👈 REVISI: Gunakan prop onExport
        onCopy={handleCopy}
        onAI={handleAI}
        drawMode={drawMode}
        onToggleDraw={handleToggleDraw}
        chatOpen={chatOpen}
      />

      {/* Kertas + toolbar gambar */}
      <div className="min-h-0 min-w-0 flex-1">
        <DocsPaper
          editor={editor}
          mode={mode}
          onEditorClick={() => setMode("edit")}
          noteId={id}
          drawMode={drawMode}
          drawColor={drawColor}
          drawSize={drawSize}
          drawEraser={drawEraser}
          drawClearKey={drawClearKey}
          drawUndoKey={drawUndoKey}
          onDrawColorChange={setDrawColor}
          onDrawSizeChange={setDrawSize}
          onDrawEraserChange={setDrawEraser}
          onDrawUndo={handleDrawUndo}
          onDrawClear={handleDrawClear}
          onDrawExit={handleDrawExit}
        />
      </div>

      {/* Panel chat kanan */}
      {chatOpen && (
        <ChatPanel
          onClose={() => setChatOpen(false)}
          noteId={id}
          documentTitle={title}
          getDocumentContext={handleGetDocumentContext}
          getDocumentHtml={handleGetDocumentHtml}
          onDocumentUpdated={handleDocumentUpdated}
        />
      )}
    </div>
  );
}