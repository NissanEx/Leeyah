"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  getTrashedFolders,
  getTrashedNotes,
  restoreFolder,
  restoreNote,
  deleteFolderPermanent,
  deleteNotePermanent,
  emptyTrash,
  restoreFolderFromBackend,   // ← TAMBAH
  type Folder,
  type Note,
} from "@/lib/notebook";
import { TrashContext, type TrashContextValue } from "./components/TrashContext";

export default function TrashLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();

  const [folders, setFolders] = useState<Folder[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState<string | null>(null);

  /* ============================================================
     LOAD DATA
     ============================================================ */
  const loadTrash = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [f, n] = await Promise.all([
        getTrashedFolders(),
        getTrashedNotes(),
      ]);
      setFolders(f);
      setNotes(n);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTrash();
  }, [loadTrash]);

  /* ============================================================
     HANDLERS
     ============================================================ */
  const handleRestoreFolder = useCallback(
  async (folderId: string) => {
    setProcessing(folderId);
    try {
      const restoredName = await restoreFolderFromBackend(folderId);

      if (restoredName) {
        const FOLDERS_KEY = "notebook_custom_folders";
        try {
          const raw = localStorage.getItem(FOLDERS_KEY);
          const list: string[] = raw ? JSON.parse(raw) : [];
          if (!list.includes(restoredName)) {
            list.push(restoredName);
            localStorage.setItem(FOLDERS_KEY, JSON.stringify(list));
          }
        } catch (err) {
          console.error("sync restore error:", err);
        }
      }

      /* ⚡ Panggil loadTrash (bukan refresh) */
      await loadTrash();
    } catch (err) {
      console.error(err);
    } finally {
      setProcessing(null);
    }
  },
  [loadTrash]
);
  const handleDeleteFolderPermanent = useCallback(
    async (id: string) => {
      const ok = confirm(
        "Hapus folder ini PERMANEN? Catatan di dalamnya juga akan terhapus selamanya."
      );
      if (!ok) return;

      setProcessing(id);
      try {
        await deleteFolderPermanent(id);
        setFolders((prev) => prev.filter((f) => f.id !== id));
        setNotes((prev) => prev.filter((n) => n.folder_id !== id));
      } catch (e: any) {
        alert("Gagal hapus folder: " + e.message);
      } finally {
        setProcessing(null);
      }
    },
    []
  );

  const handleRestoreNote = useCallback(
    async (id: string) => {
      setProcessing(id);
      try {
        await restoreNote(id);
        setNotes((prev) => prev.filter((n) => n.id !== id));
      } catch (e: any) {
        alert("Gagal pulihkan catatan: " + e.message);
      } finally {
        setProcessing(null);
      }
    },
    []
  );

  const handleDeleteNotePermanent = useCallback(
    async (id: string) => {
      const ok = confirm("Hapus catatan ini PERMANEN?");
      if (!ok) return;

      setProcessing(id);
      try {
        await deleteNotePermanent(id);
        setNotes((prev) => prev.filter((n) => n.id !== id));
      } catch (e: any) {
        alert("Gagal hapus catatan: " + e.message);
      } finally {
        setProcessing(null);
      }
    },
    []
  );

  const handleEmptyTrash = useCallback(
    async () => {
      const total = folders.length + notes.length;
      const ok = confirm(
        `Hapus SEMUA ${total} item di Trash secara PERMANEN?\n\nTindakan ini tidak bisa dibatalkan.`
      );
      if (!ok) return;

      setProcessing("__empty__");
      try {
        await emptyTrash();
        setFolders([]);
        setNotes([]);
      } catch (e: any) {
        alert("Gagal mengosongkan Trash: " + e.message);
      } finally {
        setProcessing(null);
      }
    },
    [folders.length, notes.length]
  );

  /* ============================================================
     CONTEXT VALUE
     ============================================================ */
  const value: TrashContextValue = useMemo(
    () => ({
      folders,
      notes,
      loading,
      error,
      processing,
      totalItems: folders.length + notes.length,
      loadTrash,
      handleRestoreFolder,
      handleDeleteFolderPermanent,
      handleRestoreNote,
      handleDeleteNotePermanent,
      handleEmptyTrash,
    }),
    [
      folders,
      notes,
      loading,
      error,
      processing,
      loadTrash,
      handleRestoreFolder,
      handleDeleteFolderPermanent,
      handleRestoreNote,
      handleDeleteNotePermanent,
      handleEmptyTrash,
    ]
  );

  return (
    <TrashContext.Provider value={value}>{children}</TrashContext.Provider>
  );
}