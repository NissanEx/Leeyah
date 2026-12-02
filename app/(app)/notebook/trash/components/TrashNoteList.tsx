"use client";

import { File, RotateCcw, Trash2, Loader2 } from "lucide-react";
import { useTrash } from "./TrashContext";

export default function TrashNoteList() {
  const {
    notes,
    processing,
    handleRestoreNote,
    handleDeleteNotePermanent,
  } = useTrash();

  if (notes.length === 0) return null;

  return (
    <section>
      <h2 className="mb-4 text-xs font-bold uppercase tracking-wider text-gray-400">
        Catatan ({notes.length})
      </h2>

      <div className="flex flex-col">
        {notes.map((note) => {
          const isProcessing = processing === note.id;

          return (
            <div
              key={note.id}
              className="group flex items-center justify-between border-b border-gray-100 py-3 last:border-0"
            >
              <div className="flex min-w-0 items-center gap-3">
                <File
                  className="h-5 w-5 shrink-0 text-gray-500"
                  strokeWidth={1.8}
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-gray-800">
                    {note.title}
                  </p>
                  <p className="text-[11px] text-gray-400">
                    {new Date(
                      note.deleted_at || note.updated_at
                    ).toLocaleDateString("id-ID")}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => handleRestoreNote(note.id)}
                  disabled={isProcessing}
                  title="Pulihkan"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-green-50 hover:text-green-600 disabled:opacity-40"
                >
                  {isProcessing ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <RotateCcw size={15} />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteNotePermanent(note.id)}
                  disabled={isProcessing}
                  title="Hapus permanen"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}