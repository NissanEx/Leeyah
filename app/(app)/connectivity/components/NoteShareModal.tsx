"use client";

import { useMemo, useState } from "react";
import {
  X,
  FileText,
  Search,
  Share2,
  Loader2,
  Code,
  Folder as FolderIcon,
  Presentation,
} from "lucide-react";
import type { Note } from "@/lib/notebook";

/* ============================================================
   CONSTANTS
   ============================================================ */
const CODE_EXTS = [
  ".py", ".js", ".ts", ".jsx", ".tsx",
  ".html", ".css", ".json", ".sql", ".sh", ".md",
  ".txt", ".log", ".env", ".yml", ".yaml", ".toml", ".ini", ".conf",
];

function decodeHtml(str: string): string {
  if (!str) return str;
  if (typeof window === "undefined") return str;
  const txt = document.createElement("textarea");
  txt.innerHTML = str;
  return txt.value;
}

function isCodeNote(note: Note): boolean {
  const raw = decodeHtml(note.title || "").toLowerCase();
  const last = raw.split("/").pop() || raw;
  return CODE_EXTS.some((ext) => last.endsWith(ext));
}

/* ============================================================
   TYPES
   ============================================================ */
type Tab = "catatan" | "kode" | "folder";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  notes: Note[];
  folders: string[];
  loading: boolean;
  onShareNote: (note: Note) => Promise<void>;
  onShareFolder: (folderName: string, noteIds: string[]) => Promise<void>;
};

/* ============================================================
   COMPONENT
   ============================================================ */
export default function NoteShareModal({
  isOpen,
  onClose,
  notes,
  folders,
  loading,
  onShareNote,
  onShareFolder,
}: Props) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>("catatan");
  const [sharing, setSharing] = useState<string | null>(null);

  /* ============================================================
     SPLIT NOTES
     ============================================================ */
  const { docNotes, codeNotes } = useMemo(() => {
    const docs: Note[] = [];
    const code: Note[] = [];
    notes.forEach((n) => {
      if (isCodeNote(n)) code.push(n);
      else docs.push(n);
    });
    return { docNotes: docs, codeNotes: code };
  }, [notes]);

  /* ============================================================
     FILTER
     ============================================================ */
  const q = query.toLowerCase();
  const filteredDocs = docNotes.filter((n) =>
    decodeHtml(n.title || "").toLowerCase().includes(q)
  );
  const filteredCode = codeNotes.filter((n) =>
    decodeHtml(n.title || "").toLowerCase().includes(q)
  );
  const filteredFolders = folders.filter((f) => f.toLowerCase().includes(q));

  /* ============================================================
     HANDLERS
     ============================================================ */
  const handleShareNote = async (note: Note) => {
    setSharing(note.id);
    try {
      await onShareNote(note);
      handleClose();
    } finally {
      setSharing(null);
    }
  };

  const handleShareFolder = async (folderName: string) => {
    const noteIds = notes
      .filter((n) =>
        decodeHtml(n.title || "").startsWith(`${folderName}/`)
      )
      .map((n) => n.id);

    if (noteIds.length === 0) {
      alert("Folder ini kosong. Tidak ada yang bisa dibagikan.");
      return;
    }

    setSharing(`folder:${folderName}`);
    try {
      await onShareFolder(folderName, noteIds);
      handleClose();
    } finally {
      setSharing(null);
    }
  };

  const handleClose = () => {
    setQuery("");
    setTab("catatan");
    onClose();
  };

  if (!isOpen) return null;

  /* ============================================================
     TABS CONFIG
     ============================================================ */
  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "catatan", label: "Catatan", count: docNotes.length },
    { key: "kode", label: "Kode", count: codeNotes.length },
    { key: "folder", label: "Folder", count: folders.length },
  ];

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="fixed left-1/2 top-1/2 z-[70] flex max-h-[80vh] w-full max-w-md -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl">
        {/* ==================== HEADER ==================== */}
        <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-black text-white">
              <Share2 size={14} />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">Bagikan</p>
              <p className="text-[10px] text-gray-500">
                Pilih catatan, kode, atau folder
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-7 w-7 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-900"
            aria-label="Tutup"
          >
            <X size={14} />
          </button>
        </div>

        {/* ==================== TABS ==================== */}
        <div className="shrink-0 border-b border-gray-100 px-3">
          <div className="flex items-center gap-1">
            {tabs.map((t) => {
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`relative flex items-center gap-1.5 px-3 py-2.5 text-[11px] font-medium transition-colors ${
                    active
                      ? "text-black"
                      : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  {t.label}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${
                      active
                        ? "bg-black text-white"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {t.count}
                  </span>
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-black" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* ==================== SEARCH ==================== */}
        <div className="shrink-0 border-b border-gray-100 px-4 py-3">
          <div className="relative">
            <Search
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                tab === "folder"
                  ? "Cari folder..."
                  : tab === "kode"
                  ? "Cari file kode..."
                  : "Cari catatan..."
              }
              autoFocus
              className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-3 text-xs text-gray-800 placeholder-gray-400 focus:border-black focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* ==================== LIST ==================== */}
        <div className="flex-1 overflow-y-auto [scrollbar-width:thin]">
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 size={20} className="animate-spin text-gray-400" />
            </div>
          ) : tab === "folder" ? (
            /* ============ FOLDER TAB ============ */
            filteredFolders.length === 0 ? (
              <EmptyState
                icon={<FolderIcon size={28} className="text-gray-300" />}
                text={query ? "Tidak ditemukan" : "Belum ada folder"}
              />
            ) : (
              <div className="divide-y divide-gray-50">
                {filteredFolders.map((f) => {
                  const noteCount = notes.filter((n) =>
                    decodeHtml(n.title || "").startsWith(`${f}/`)
                  ).length;
                  const isSharing = sharing === `folder:${f}`;

                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => handleShareFolder(f)}
                      disabled={isSharing}
                      className="group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 disabled:opacity-50"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600 transition group-hover:bg-black group-hover:text-white">
                        <FolderIcon size={14} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-gray-900">
                          {f}
                        </p>
                        <p className="truncate text-[10px] text-gray-500">
                          {noteCount} catatan
                        </p>
                      </div>
                      {isSharing ? (
                        <Loader2
                          size={14}
                          className="shrink-0 animate-spin text-gray-400"
                        />
                      ) : (
                        <Share2
                          size={14}
                          className="shrink-0 text-gray-400 opacity-0 transition group-hover:opacity-100"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )
          ) : tab === "kode" ? (
            /* ============ KODE TAB ============ */
            filteredCode.length === 0 ? (
              <EmptyState
                icon={<Code size={28} className="text-gray-300" />}
                text={query ? "Tidak ditemukan" : "Belum ada file kode"}
              />
            ) : (
              <div className="divide-y divide-gray-50">
                {filteredCode.map((note) => (
                  <NoteRow
                    key={note.id}
                    note={note}
                    icon={<Code size={14} />}
                    isSharing={sharing === note.id}
                    onClick={() => handleShareNote(note)}
                  />
                ))}
              </div>
            )
          ) : (
            /* ============ CATATAN TAB ============ */
            filteredDocs.length === 0 ? (
              <EmptyState
                icon={<FileText size={28} className="text-gray-300" />}
                text={query ? "Tidak ditemukan" : "Belum ada catatan"}
              />
            ) : (
              <div className="divide-y divide-gray-50">
                {filteredDocs.map((note) => (
                  <NoteRow
                    key={note.id}
                    note={note}
                    icon={
                      note.type === "ppt" ? (
                        <Presentation size={14} />
                      ) : (
                        <FileText size={14} />
                      )
                    }
                    isSharing={sharing === note.id}
                    onClick={() => handleShareNote(note)}
                  />
                ))}
              </div>
            )
          )}
        </div>
      </div>
    </>
  );
}

/* ============================================================
   SUB-COMPONENTS
   ============================================================ */
function EmptyState({
  icon,
  text,
}: {
  icon: React.ReactNode;
  text: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <div className="mb-2">{icon}</div>
      <p className="text-xs text-gray-500">{text}</p>
    </div>
  );
}

function NoteRow({
  note,
  icon,
  isSharing,
  onClick,
}: {
  note: Note;
  icon: React.ReactNode;
  isSharing: boolean;
  onClick: () => void;
}) {
  const raw = decodeHtml(note.title || "Tanpa judul");
  const display = raw.split("/").pop()?.trim() || raw;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isSharing}
      className="group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 disabled:opacity-50"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600 transition group-hover:bg-black group-hover:text-white">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-gray-900">
          {display}
        </p>
        <p className="truncate text-[10px] text-gray-500">
          {note.content_preview || "Belum ada isi"}
        </p>
      </div>
      {isSharing ? (
        <Loader2
          size={14}
          className="shrink-0 animate-spin text-gray-400"
        />
      ) : (
        <Share2
          size={14}
          className="shrink-0 text-gray-400 opacity-0 transition group-hover:opacity-100"
        />
      )}
    </button>
  );
}