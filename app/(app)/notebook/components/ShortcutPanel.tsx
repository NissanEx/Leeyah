"use client";

import { useState } from "react";
import { Folder, Plus, X, FolderPlus } from "lucide-react";

/* ============================================================
   PROPS
   ============================================================ */
type ShortcutPanelProps = {
  shortcuts: readonly string[];
  customFolders: string[];
  activeFolder: string | null;
  onOpenFolder: (name: string) => void;
  onAddFolder: (name: string) => void;
  onRemoveFolder: (name: string) => void;
};

/* ============================================================
   COMPONENT
   ============================================================ */
export default function ShortcutPanel({
  shortcuts,
  customFolders,
  activeFolder,
  onOpenFolder,
  onAddFolder,
  onRemoveFolder,
}: ShortcutPanelProps) {
  const [showInput, setShowInput] = useState(false);
  const [inputValue, setInputValue] = useState("");

  const totalFolders = shortcuts.length + customFolders.length;

  const handleSubmit = () => {
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    onAddFolder(trimmed);
    setInputValue("");
    setShowInput(false);
  };

  const handleCancel = () => {
    setInputValue("");
    setShowInput(false);
  };

  return (
    <section className="mt-8">
      {/* ==================== HEADER ==================== */}
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-white">Shortcut</h2>
          {totalFolders > 0 && (
            <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-gray-300">
              {totalFolders}
            </span>
          )}
        </div>

        <button
          onClick={() => setShowInput((v) => !v)}
          className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-gray-300 transition hover:border-white/40 hover:bg-white/10 hover:text-white"
        >
          <Plus size={11} /> Folder Baru
        </button>
      </div>

      {/* ==================== INPUT FOLDER BARU ==================== */}
      {showInput && (
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-white/20 bg-black/40 p-2 backdrop-blur-md">
          <Folder
            size={16}
            className="shrink-0 text-gray-400"
            strokeWidth={1.6}
          />
          <input
            autoFocus
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSubmit();
              if (e.key === "Escape") handleCancel();
            }}
            placeholder="Nama folder baru..."
            className="flex-1 bg-transparent text-sm text-white placeholder-gray-500 focus:outline-none"
          />
          <button
            onClick={handleSubmit}
            disabled={!inputValue.trim()}
            className="rounded-lg bg-white px-3 py-1.5 text-[11px] font-medium text-gray-900 transition hover:bg-gray-200 disabled:opacity-40"
          >
            Tambah
          </button>
          <button
            onClick={handleCancel}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Batal"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* ==================== PANEL ==================== */}
      <div className="overflow-hidden rounded-xl border border-white/20 bg-black/30 backdrop-blur-md">
        {totalFolders === 0 ? (
          /* EMPTY STATE */
          <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white/5">
              <FolderPlus
                size={22}
                className="text-gray-500"
                strokeWidth={1.4}
              />
            </div>
            <p className="text-sm font-medium text-white">
              Belum ada folder
            </p>
            <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-gray-400">
              Buat folder untuk mengelompokkan catatan, kode, atau dokumen
              Anda.
            </p>
            <button
              onClick={() => setShowInput(true)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[11px] font-medium text-gray-900 transition hover:bg-gray-200"
            >
              <Plus size={11} /> Buat Folder Pertama
            </button>
          </div>
        ) : (
          /* LIST FOLDER */
          <div className="flex overflow-x-auto">
            {shortcuts.map((name) => (
              <ShortcutItem
                key={name}
                name={name}
                active={activeFolder === name}
                onClick={() => onOpenFolder(name)}
              />
            ))}

            {customFolders.map((name) => (
              <ShortcutItem
                key={name}
                name={name}
                active={activeFolder === name}
                onClick={() => onOpenFolder(name)}
                onRemove={() => onRemoveFolder(name)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function ShortcutItem({
  name,
  active,
  onClick,
  onRemove,
}: {
  name: string;
  active: boolean;
  onClick: () => void;
  onRemove?: () => void;
}) {
  return (
    <div className="group/folder relative flex w-[140px] shrink-0 flex-col items-center transition-colors hover:bg-white/5">
      <button
        onClick={onClick}
        className="flex w-full flex-col items-center gap-3 px-4 py-6 text-center"
      >
        <Folder
          size={52}
          className={`transition ${
            active
              ? "fill-white/20 text-white"
              : "fill-white/5 text-gray-500 group-hover/folder:fill-white/10 group-hover/folder:text-gray-300"
          }`}
          strokeWidth={1.2}
        />

        <p
          className={`text-[10px] leading-tight transition ${
            active
              ? "font-bold text-white"
              : "font-medium text-gray-400 group-hover/folder:text-white"
          }`}
        >
          {name}
        </p>
      </button>

      {onRemove && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-gray-300 opacity-0 shadow-sm ring-1 ring-white/20 backdrop-blur-sm transition hover:bg-red-500 hover:text-white hover:ring-red-500 group-hover/folder:opacity-100"
          title="Hapus folder"
          aria-label={`Hapus folder ${name}`}
        >
          <X size={11} />
        </button>
      )}
    </div>
  );
}