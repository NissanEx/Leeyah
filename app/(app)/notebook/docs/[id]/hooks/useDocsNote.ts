"use client";

import { useCallback, useEffect, useState } from "react";
import { getNote, updateNote, type Note } from "@/lib/notebook";

type UseDocsNoteResult = {
  note: Note | null;
  title: string;
  loading: boolean;
  error: string | null;
  saving: boolean;
  save: (html: string) => Promise<boolean>;
};

export function useDocsNote(id: string): UseDocsNoteResult {
  const [note, setNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const n = await getNote(id);
        if (!n) throw new Error("Dokumen tidak ditemukan");
        if (!cancelled) setNote(n);
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const save = useCallback(
    async (html: string) => {
      if (!note) return false;
      setSaving(true);
      try {
        await updateNote(note.id, { content: html });
        return true;
      } catch (e) {
        console.error("[useDocsNote] save error:", e);
        return false;
      } finally {
        setSaving(false);
      }
    },
    [note]
  );

  return {
    note,
    title: note?.title ?? "",
    loading,
    error,
    saving,
    save,
  };
}