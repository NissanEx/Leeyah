"use client";

import { useEffect, useRef, useState } from "react";
import {
  FileText,
  Plus,
  X,
  Folder,
  MoreHorizontal,
  Code,
  Presentation,
  FolderPlus,
  ChevronDown,
  ChevronRight,
  CornerDownRight,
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

/* ============================================================
   HELPERS
   ============================================================ */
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

function notesInPath(notes: Note[], path: string): Note[] {
  return notes.filter((n) => {
    const title = decodeHtml(n.title || "");
    if (path === "") return !title.includes("/");
    if (!title.startsWith(`${path}/`)) return false;
    const rest = title.slice(path.length + 1);
    return rest.length > 0 && !rest.includes("/");
  });
}

function childFoldersOf(
  subFolders: string[],
  notes: Note[],
  path: string
): string[] {
  const all = new Set<string>();

  subFolders.forEach((f) => all.add(f));

  notes.forEach((n) => {
    const title = decodeHtml(n.title || "");
    const lastSlash = title.lastIndexOf("/");
    if (lastSlash > 0) {
      all.add(title.slice(0, lastSlash).trim());
    }
  });

  return Array.from(all)
    .filter((p) => {
      if (path === "") return p.length > 0 && !p.includes("/");
      if (!p.startsWith(`${path}/`)) return false;
      const rest = p.slice(path.length + 1);
      return rest.length > 0 && !rest.includes("/");
    })
    .sort();
}

/* ============================================================
   PROPS
   ============================================================ */
type FolderPanelProps = {
  folderName: string;
  allNotes: Note[];
  placedIds: string[];
  menuOpenId: string | null;
  menuRef: React.RefObject<HTMLDivElement | null>;
  subFolders: string[];
  onClose: () => void;
  onCreateDoc: (path: string) => void;
  onCreatePpt: (path: string) => void;
  onCreateKode: (path: string) => void;
  onCreateFolder: (parentPath: string) => void;
  onOpenNote: (note: Note) => void;
  onToggleMenu: (noteId: string | null) => void;
  renderNoteMenu: (note: Note, isPlaced: boolean) => React.ReactNode;
  onMoveNoteToFolder: (note: Note, targetPath: string | null) => void;
};

/* ============================================================
   COMPONENT
   ============================================================ */
export default function FolderPanel({
  folderName,
  allNotes,
  placedIds,
  menuOpenId,
  menuRef,
  subFolders,
  onClose,
  onCreateDoc,
  onCreatePpt,
  onCreateKode,
  onCreateFolder,
  onOpenNote,
  onToggleMenu,
  renderNoteMenu,
  onMoveNoteToFolder,
}: FolderPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const plusMenuRef = useRef<HTMLDivElement>(null);

  const [plusMenuOpen, setPlusMenuOpen] = useState(false);

  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    [folderName]: true,
  });

  const [focusedPath, setFocusedPath] = useState<string>(folderName);

  const [draggingNoteId, setDraggingNoteId] = useState<string | null>(null);
  const [dragOverPath, setDragOverPath] = useState<string | null>(null);
  const [rootDragOver, setRootDragOver] = useState(false);

  const handleFolderClick = (path: string) => {
    if (focusedPath === path && path !== folderName) {
      setFocusedPath(folderName);
    } else {
      setFocusedPath(path);
    }
    setExpanded((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  useEffect(() => {
    const t = setTimeout(() => {
      panelRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 80);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!plusMenuOpen) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      if (plusMenuRef.current?.contains(target)) return;
      setPlusMenuOpen(false);
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, [plusMenuOpen]);

  const countItemsDeep = (path: string): number => {
    const notesHere = notesInPath(allNotes, path).length;
    const children = childFoldersOf(subFolders, allNotes, path);
    let total = notesHere + children.length;
    children.forEach((child) => {
      total += countItemsDeep(child);
    });
    return total;
  };

  /* ============================================================
     DRAG HANDLERS
     ============================================================ */
  const handleDragStart = (e: React.DragEvent, note: Note) => {
    setDraggingNoteId(note.id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("application/x-note-id", note.id);
    e.dataTransfer.setData("text/plain", note.id);
  };

  const handleDragEnd = () => {
    setDraggingNoteId(null);
    setDragOverPath(null);
    setRootDragOver(false);
  };

  const handleDragOver = (e: React.DragEvent, path: string) => {
    if (!draggingNoteId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverPath(path);
  };

  const handleDragLeave = (e: React.DragEvent, path: string) => {
    const related = e.relatedTarget as Node | null;
    /* Kalau keluar ke luar element ini (bukan ke child), clear */
    if (!related || !e.currentTarget.contains(related)) {
      if (dragOverPath === path) setDragOverPath(null);
    }
  };

  const handleDrop = (e: React.DragEvent, targetPath: string) => {
    e.preventDefault();
    e.stopPropagation();
    const noteId =
      e.dataTransfer.getData("application/x-note-id") ||
      e.dataTransfer.getData("text/plain");
    if (!noteId) return;

    const note = allNotes.find((n) => n.id === noteId);
    if (!note) return;

    const raw = decodeHtml(note.title || "");
    const parts = raw.split("/").map((s) => s.trim());
    const filename = parts.pop() || raw;
    const currentFolder =
      parts.length > 0 ? parts.join("/").trim() : null;
    const normalizedTarget = targetPath === "" ? null : targetPath;

    if (currentFolder === normalizedTarget) {
      setDraggingNoteId(null);
      setDragOverPath(null);
      return;
    }

    onMoveNoteToFolder(note, normalizedTarget);
    setDraggingNoteId(null);
    setDragOverPath(null);
    setRootDragOver(false);
  };

  /* ============================================================
     NOTE ROW — Light
     ============================================================ */
  const renderNoteRow = (note: Note, depth: number) => {
    const raw = decodeHtml(note.title || "Tanpa judul");
    const parts = raw.split("/").map((s) => s.trim());
    const display = parts.length > 1 ? parts[parts.length - 1] : raw;
    const isMenuOpen = menuOpenId === note.id;
    const isPlaced = placedIds.includes(note.id);
    const code = isCodeNote(note);
    const isDragging = draggingNoteId === note.id;

    return (
      <div
        key={note.id}
        draggable
        onDragStart={(e) => handleDragStart(e, note)}
        onDragEnd={handleDragEnd}
        onDoubleClick={() => onOpenNote(note)}
        className={`group relative flex cursor-grab items-center gap-1.5 rounded-md py-1.5 pr-2 transition-colors active:cursor-grabbing ${
          isDragging ? "opacity-40" : "hover:bg-gray-100"
        }`}
        style={{ paddingLeft: 8 + depth * 14 + 18 }}
      >
        <div className="flex w-3 shrink-0 items-center justify-center text-gray-500">
          {code ? (
            <Code size={13} />
          ) : note.type === "ppt" ? (
            <Presentation size={13} />
          ) : (
            <FileText size={13} />
          )}
        </div>

        <span className="min-w-0 flex-1 truncate text-[12px] text-gray-800">
          {display}
        </span>

        {isPlaced && (
          <span className="shrink-0 text-[9px] font-medium text-gray-400">
            graph
          </span>
        )}

        <div className="relative shrink-0" ref={isMenuOpen ? menuRef : null}>
          <button
            type="button"
            data-menu-trigger
            onClick={(e) => {
              e.stopPropagation();
              onToggleMenu(isMenuOpen ? null : note.id);
            }}
            onPointerDown={(e) => e.stopPropagation()}
            className="flex h-5 w-5 items-center justify-center rounded text-gray-500 opacity-0 transition-all group-hover:opacity-100 hover:bg-gray-200 hover:text-gray-900"
            style={{ opacity: isMenuOpen ? 1 : undefined }}
          >
            <MoreHorizontal size={13} />
          </button>
          {isMenuOpen && renderNoteMenu(note, isPlaced)}
        </div>
      </div>
    );
  };

  /* ============================================================
     FOLDER ROW — Light
     ============================================================ */
  const renderFolderRow = (
    path: string,
    displayName: string,
    depth: number
  ) => {
    const isOpen = !!expanded[path];
    const isFocused = focusedPath === path;
    const isDragOver = dragOverPath === path;
    const children = childFoldersOf(subFolders, allNotes, path);
    const notes = notesInPath(allNotes, path);
    const hasChildren = children.length + notes.length > 0;
    const totalDeep = countItemsDeep(path);

    return (
      <div key={path}>
        <div
          onDragOver={(e) => handleDragOver(e, path)}
          onDragLeave={(e) => handleDragLeave(e, path)}
          onDrop={(e) => handleDrop(e, path)}
          className={`group flex items-center gap-1.5 rounded-md py-1.5 pr-2 transition-all ${
            isDragOver
              ? "bg-blue-50 ring-1 ring-blue-300"
              : isFocused
              ? "bg-gray-100"
              : "hover:bg-gray-50"
          }`}
          style={{ paddingLeft: 8 + depth * 14 }}
        >
          <button
            onClick={() => handleFolderClick(path)}
            className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
            title={
              isFocused
                ? "Klik lagi untuk target root"
                : "Klik untuk target folder ini"
            }
          >
            <ChevronRight
              size={12}
              className={`shrink-0 text-gray-400 transition-transform ${
                isOpen ? "rotate-90" : ""
              } ${!hasChildren ? "opacity-30" : ""}`}
            />
            <Folder
              size={14}
              className={`shrink-0 ${
                isDragOver
                  ? "text-blue-500"
                  : isFocused
                  ? "text-gray-900"
                  : "text-gray-500"
              }`}
              strokeWidth={isFocused || isDragOver ? 2 : 1.6}
            />
            <span
              className={`min-w-0 flex-1 truncate text-[12px] ${
                isDragOver
                  ? "font-bold text-blue-600"
                  : isFocused
                  ? "font-bold text-gray-900"
                  : "font-semibold text-gray-700"
              }`}
            >
              {displayName}
            </span>

            {isFocused && !isDragOver && (
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gray-900" />
            )}

            <span className="shrink-0 text-[10px] text-gray-400">
              {totalDeep}
            </span>
          </button>
        </div>

        {isOpen && hasChildren && (
          <div
            className="border-l border-gray-200"
            style={{ marginLeft: 8 + depth * 14 + 11 }}
          >
            {children.map((childPath) => {
              const childName = childPath.slice(path.length + 1).trim();
              return renderFolderRow(childPath, childName, depth + 1);
            })}
            {notes.map((n) => renderNoteRow(n, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  /* ============================================================
     BREADCRUMB & COUNT
     ============================================================ */
  const pathParts = folderName.split("/").map((s) => s.trim());

  const totalRootItems =
    notesInPath(allNotes, folderName).length +
    childFoldersOf(subFolders, allNotes, folderName).length;

  const handlePick = (action: () => void) => {
    setPlusMenuOpen(false);
    action();
  };

  const focusedDisplayName = (() => {
    if (focusedPath === folderName) return "folder ini";
    const parts = focusedPath.split("/").map((s) => s.trim());
    return parts[parts.length - 1];
  })();

  const isRootFocused = focusedPath === folderName;

  return (
    <div
      ref={panelRef}
      className="mt-4 flex h-[420px] flex-col overflow-hidden rounded-xl border border-gray-200 bg-white"
    >
      {/* ==================== HEADER — Light ==================== */}
      <div className="flex shrink-0 items-center justify-between border-b border-gray-100 bg-white px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center text-gray-900">
            <Folder size={20} strokeWidth={1.6} />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-gray-900">
              {pathParts.join(" › ")}
            </h3>
            <p className="text-[10px] text-gray-500">
              {totalRootItems} item di folder ini
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <div className="relative" ref={plusMenuRef}>
            <button
              onClick={() => setPlusMenuOpen((v) => !v)}
              className={`flex h-8 items-center gap-1.5 rounded-lg bg-gray-900 px-3 text-[11px] font-medium text-white transition hover:bg-gray-800 ${
                plusMenuOpen ? "bg-gray-800" : ""
              }`}
              title={`Tambah ke: ${focusedDisplayName}`}
            >
              <Plus size={12} strokeWidth={2.5} />
              Tambah
              <ChevronDown
                size={11}
                className={`transition-transform ${
                  plusMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {plusMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-1 w-52 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="border-b border-gray-100 bg-gray-50 px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-[9px] font-medium uppercase tracking-wider text-gray-500">
                        Tambah ke
                      </p>
                      <p className="truncate text-[11px] font-semibold text-gray-900">
                        {focusedDisplayName}
                      </p>
                    </div>
                    {!isRootFocused && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setFocusedPath(folderName);
                        }}
                        className="flex h-5 shrink-0 items-center rounded px-1.5 text-[9px] font-medium text-gray-500 transition hover:bg-gray-200 hover:text-gray-900"
                      >
                        Ke folder ini
                      </button>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => handlePick(() => onCreateKode(focusedPath))}
                  className="flex w-full items-center gap-2 border-b border-gray-100 px-3 py-2 text-left text-xs text-gray-700 transition hover:bg-gray-50"
                >
                  <Code size={13} className="text-gray-900" strokeWidth={1.8} />
                  <span className="flex-1 font-medium">Kode</span>
                  <span className="text-[9px] text-gray-500">.py .js .ts</span>
                </button>

                <button
                  onClick={() => handlePick(() => onCreateDoc(focusedPath))}
                  className="flex w-full items-center gap-2 border-b border-gray-100 px-3 py-2 text-left text-xs text-gray-700 transition hover:bg-gray-50"
                >
                  <FileText size={13} className="text-gray-900" strokeWidth={1.8} />
                  <span className="flex-1 font-medium">Dokumen</span>
                  <span className="text-[9px] text-gray-500">Word</span>
                </button>

                <button
                  onClick={() => handlePick(() => onCreatePpt(focusedPath))}
                  className="flex w-full items-center gap-2 border-b border-gray-100 px-3 py-2 text-left text-xs text-gray-700 transition hover:bg-gray-50"
                >
                  <Presentation
                    size={13}
                    className="text-gray-900"
                    strokeWidth={1.8}
                  />
                  <span className="flex-1 font-medium">Presentasi</span>
                  <span className="text-[9px] text-gray-500">PPT</span>
                </button>

                <button
                  onClick={() => handlePick(() => onCreateFolder(focusedPath))}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-gray-700 transition hover:bg-gray-50"
                >
                  <FolderPlus
                    size={13}
                    className="text-gray-900"
                    strokeWidth={1.8}
                  />
                  <span className="flex-1 font-medium">Folder</span>
                  <span className="text-[9px] text-gray-500">baru</span>
                </button>
              </div>
            )}
          </div>

          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
            aria-label="Tutup folder"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* ==================== DROP ZONE ROOT — Light ==================== */}
      <div
        onDragOver={(e) => {
          if (!draggingNoteId) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
          setRootDragOver(true);
          setDragOverPath(null);
        }}
        onDragLeave={() => setRootDragOver(false)}
        onDrop={(e) => handleDrop(e, "")}
        className={`flex shrink-0 items-center gap-2 border-b px-4 py-2 text-[11px] transition-all ${
          draggingNoteId
            ? rootDragOver
              ? "border-blue-300 bg-blue-100 text-blue-700"
              : "border-dashed border-blue-300 bg-blue-50 text-blue-600"
            : "border-gray-100 bg-white text-transparent"
        }`}
        style={{ visibility: draggingNoteId ? "visible" : "hidden" }}
      >
        <CornerDownRight size={12} />
        <span className="font-medium">
          Lepas di sini untuk pindah ke root folder
        </span>
      </div>

      {/* ==================== BODY — Light ==================== */}
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setFocusedPath(folderName);
          }
        }}
        className="flex min-h-full flex-col px-2"
      >
        {totalRootItems === 0 ? (
          <div className="mx-3 flex h-[calc(100%-16px)] flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 px-6 text-center">
            <Folder
              size={44}
              className="mb-3 text-gray-400"
              strokeWidth={1.2}
            />
            <p className="text-sm font-medium text-gray-700">
              Folder masih kosong
            </p>
            <p className="mt-1 text-[11px] text-gray-500">
              Klik tombol{" "}
              <span className="font-semibold text-gray-700">+ Tambah</span>{" "}
              di atas untuk menambah catatan atau sub-folder
            </p>
          </div>
        ) : (
          <div className="flex flex-col px-2">
            {childFoldersOf(subFolders, allNotes, folderName).map((childPath) => {
              const childName = childPath
                .slice(folderName.length + 1)
                .trim();
              return renderFolderRow(childPath, childName, 0);
            })}

            {notesInPath(allNotes, folderName).map((n) =>
              renderNoteRow(n, 0)
            )}
          </div>
        )}
      </div>
    </div>
  );
}