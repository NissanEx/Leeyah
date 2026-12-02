"use client";

import { Trash, Loader2 } from "lucide-react";
import { useTrash } from "./TrashContext";

export default function TrashHeader() {
  const { totalItems, processing, handleEmptyTrash } = useTrash();

  const isEmptying = processing === "__empty__";

  return (
    <div className="mb-8 flex items-start justify-between gap-4">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">
          Trash
        </h1>
        <p className="mt-1 text-xs text-gray-400">
          {totalItems} item terhapus · pulihkan atau hapus permanen
        </p>
      </div>

      {totalItems > 0 && (
        <button
          type="button"
          onClick={handleEmptyTrash}
          disabled={isEmptying}
          className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-red-600 transition-colors hover:text-red-700 disabled:opacity-50"
        >
          {isEmptying ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Trash size={14} />
          )}
          Kosongkan Trash
        </button>
      )}
    </div>
  );
}