"use client";

import { useCallback, useEffect, useState } from "react";
import NotepadPanel from "@/app/(app)/notebook/components/NotepadPanel";
import {
  getNote,
  updateNote,
  createNote,
  type Note,
} from "@/lib/notebook";

/* ============================================================
   CONSTANTS
   ============================================================ */
const CODE_EXTS = [
  ".py", ".js", ".ts", ".jsx", ".tsx",
  ".html", ".css", ".json", ".sql", ".sh", ".md",
  ".txt", ".log", ".env", ".yml", ".yaml", ".toml", ".ini", ".conf",
];

export const OPEN_CODE_PANEL_EVENT = "open-code-panel";

function detectLanguage(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() || "";
  const map: Record<string, string> = {
    py: "python", js: "javascript", ts: "typescript",
    html: "html", css: "css", json: "json", sql: "sql", sh: "bash",
    txt: "plaintext", log: "plaintext", md: "plaintext",
  };
  return map[ext] || "plaintext";
}

export type OpenCodePanelDetail = {
  noteId?: string;
  filename?: string;
  code?: string;
  folder?: string | null;
  language?: string;
};

/* ============================================================
   COMPONENT
   ============================================================ */
export default function CodeViewerPanel() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [panelKey, setPanelKey] = useState(0);
  const [note, setNote] = useState<Note | null>(null);
  const [initialData, setInitialData] = useState<{
    filename: string;
    code: string;
    language: string;
  } | null>(null);
  const [folderName, setFolderName] = useState<string | null>(null);

  const handleOpen = useCallback(async (detail: OpenCodePanelDetail) => {
    setOpen(true);
    setLoading(true);
    setNote(null);

    try {
      if (detail.noteId) {
        /* Fetch note dulu — tunggu sampai dapat */
        console.log("[CodeViewer] fetching note:", detail.noteId);
        const fetched = await getNote(detail.noteId);

        if (fetched) {
          console.log("[CodeViewer] ✅ note fetched:", fetched.id);
          setNote(fetched);

          const raw = fetched.title || "Tanpa judul";
          const parts = raw.split("/").map((s) => s.trim());
          const filename = parts.pop() || raw;
          const folder =
            parts.length > 0 ? parts.join("/").trim() : null;

          setInitialData({
            filename,
            code: fetched.content || "",
            language: detail.language || detectLanguage(filename),
          });
          setFolderName(folder);
          setPanelKey((k) => k + 1);
        } else {
          alert("File tidak ditemukan");
          setOpen(false);
        }
      } else {
        /* File baru tanpa noteId — tidak bisa live sync */
        console.log("[CodeViewer] no noteId — new file mode");
        setNote(null);
        setInitialData({
          filename: detail.filename || "untitled.txt",
          code: detail.code || "",
          language:
            detail.language ||
            detectLanguage(detail.filename || "untitled.txt"),
        });
        setFolderName(detail.folder || null);
        setPanelKey((k) => k + 1);
      }
    } catch (err) {
      console.error("[CodeViewer] load error:", err);
      alert("Gagal memuat file");
      setOpen(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<OpenCodePanelDetail>;
      if (custom.detail) {
        void handleOpen(custom.detail);
      }
    };
    window.addEventListener(OPEN_CODE_PANEL_EVENT, handler);
    return () => {
      window.removeEventListener(OPEN_CODE_PANEL_EVENT, handler);
    };
  }, [handleOpen]);

  const handleClose = () => {
    setOpen(false);
    setNote(null);
    setInitialData(null);
    setFolderName(null);
  };

  const handleSave = async (filename: string, content: string) => {
    if (note) {
      const raw = note.title || "";
      const parts = raw.split("/").map((s) => s.trim());
      parts.pop();
      const prefix = parts.length > 0 ? parts.join("/").trim() + "/" : "";
      const newTitle = `${prefix}${filename}`;

      await updateNote(note.id, { title: newTitle, content });
      setNote({ ...note, title: newTitle, content });
    } else {
      const prefix = folderName ? `${folderName}/` : "";
      await createNote(null, `${prefix}${filename}`, content, {
        type: "word",
      });
    }
  };

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-[150] bg-black/50 backdrop-blur-sm"
        onClick={handleClose}
        aria-hidden="true"
      />

      <div className="fixed inset-0 z-[160] flex items-center justify-center p-3 sm:p-6">
        <div
          className="relative flex h-[88vh] w-full max-w-[1000px] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {loading ? (
            <div className="flex h-full items-center justify-center">
              <p className="text-sm text-gray-500">Memuat file...</p>
            </div>
          ) : (
            <NotepadPanel
              key={panelKey}
              folderName={folderName}
              initialData={initialData}
              onSave={handleSave}
              onClose={handleClose}
              hideSave
              embedded
              noteId={note?.id ?? null}
            />
          )}
        </div>
      </div>
    </>
  );
}