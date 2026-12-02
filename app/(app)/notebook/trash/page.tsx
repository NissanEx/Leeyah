"use client";

import { Trash2, Loader2 } from "lucide-react";
import { useTrash } from "./components/TrashContext";
import TrashHeader from "./components/TrashHeader";
import TrashFolderList from "./components/TrashFolderList";
import TrashNoteList from "./components/TrashNoteList";

function isTimeoutError(msg: string): boolean {
  const lower = msg?.toLowerCase() ?? "";
  return (
    lower.includes("statement timeout") ||
    lower.includes("canceling statement") ||
    lower.includes("timeout")
  );
}

export default function TrashPage() {
  const { loading, error, totalItems } = useTrash();

  return (
    <div className="h-full overflow-y-auto px-8 py-10">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <TrashHeader />

        {/* Error */}
        {error && !isTimeoutError(error) && (
          <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Loading */}
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 size={24} className="animate-spin text-[#1e88e5]" />
          </div>
        ) : totalItems === 0 ? (
          /* Empty */
          <div className="flex min-h-[400px] items-center justify-center py-12">
            <div className="w-full max-w-md text-center">
              <Trash2
                size={72}
                className="mx-auto mb-4 text-gray-300"
                strokeWidth={1.5}
              />
              <h3 className="mb-2 text-[18px] font-normal text-gray-900">
                Trash kosong
              </h3>
              <p className="mb-6 text-sm leading-relaxed text-gray-500">
                Tidak ada item yang dihapus. Tarik catatan atau folder ke ikon
                Trash di sidebar untuk menghapusnya.
              </p>
            </div>
          </div>
        ) : (
          <>
            <TrashFolderList />
            <TrashNoteList />
          </>
        )}
      </div>
    </div>
  );
}