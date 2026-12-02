/* ============================================================
   RECENT NOTES — simpan riwayat catatan yang pernah dibuka
   Urutan tetap (first-in, first-out) — tidak reorder saat diklik
   ============================================================ */
/* ============================================================
   RECENT NOTES — simpan riwayat catatan yang pernah dibuka
   ============================================================ */

export type RecentNote = {
  id: string;
  title: string;
  color: string;
  openedAt: number;
};

const STORAGE_KEY = "recent_notes";
const MAX_ITEMS = 6;

/* ============================================================
   GET — baca semua recent notes
   ============================================================ */
export function getRecentNotes(): RecentNote[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    /* Defensive filter — buang item invalid */
    return parsed.filter(
      (n): n is RecentNote =>
        !!n &&
        typeof n.id === "string" &&
        n.id.length > 0 &&
        typeof n.title === "string"
    );
  } catch {
    return [];
  }
}

/* ============================================================
   ADD — tambah / update recent note
   - FIFO order (tidak reorder kalau sudah ada)
   - Update title/color saja tanpa ubah posisi
   - Kalau baru → tambah di belakang
   ============================================================ */
export function addRecentNote(note: {
  id: string;
  title: string;
  color: string;
}) {
  if (typeof window === "undefined") return;
  if (!note.id) return;

  try {
    const current = getRecentNotes();

    /* ---------- Kalau sudah ada → JANGAN reorder ---------- */
    if (current.some((n) => n.id === note.id)) {
      const updated = current.map((n) =>
        n.id === note.id
          ? {
              ...n,
              title: note.title || n.title,
              color: note.color || n.color,
              /* Update openedAt untuk timestamp terbaru */
              openedAt: Date.now(),
            }
          : n
      );

      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent("recent-notes-updated"));
      return;
    }

    /* ---------- Kalau baru → tambah di BELAKANG ---------- */
    const updated: RecentNote[] = [
      ...current,
      {
        id: note.id,
        title: note.title || "Tanpa judul",
        color: note.color || "yellow",
        openedAt: Date.now(),
      },
    ].slice(-MAX_ITEMS); /* Ambil N terakhir */

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent("recent-notes-updated"));
  } catch {}
}

/* ============================================================
   REMOVE — hapus dari daftar
   ============================================================ */
export function removeRecentNote(id: string) {
  if (typeof window === "undefined") return;
  try {
    const updated = getRecentNotes().filter((n) => n.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent("recent-notes-updated"));
  } catch {}
}

/* ============================================================
   CLEAR — hapus semua (opsional)
   ============================================================ */
export function clearRecentNotes() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent("recent-notes-updated"));
  } catch {}
}