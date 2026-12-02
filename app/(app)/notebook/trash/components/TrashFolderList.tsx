"use client";

import { FolderOpen, RotateCcw, Trash2, Loader2 } from "lucide-react";
import { useTrash } from "./TrashContext";

export default function TrashFolderList() {
  const {
    folders,
    processing,
    handleRestoreFolder,
    handleDeleteFolderPermanent,
  } = useTrash();

  if (folders.length === 0) return null;

  return (
    <section className="mb-10">
      <h2 className="mb-4 text-xs font-bold uppercase tracking-wider text-gray-400">
        Folder ({folders.length})
      </h2>

      <div className="flex flex-col">
        {folders.map((folder) => {
          const isProcessing = processing === folder.id;

          return (
            <div
              key={folder.id}
              className="group flex items-center justify-between border-b border-gray-100 py-3 last:border-0"
            >
              <div className="flex min-w-0 items-center gap-3">
                <FolderOpen
                  className="h-5 w-5 shrink-0 text-gray-700"
                  strokeWidth={1.8}
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-gray-800">
                    {folder.name}
                  </p>
                  <p className="text-[11px] text-gray-400">
                    {new Date(
                      folder.deleted_at || folder.updated_at
                    ).toLocaleDateString("id-ID")}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => handleRestoreFolder(folder.id)}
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
                  onClick={() => handleDeleteFolderPermanent(folder.id)}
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