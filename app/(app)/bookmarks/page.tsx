"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  Bookmark, 
  Trash2, 
  ExternalLink, 
  BookOpen, 
  Quote,
  Calendar,
  Building2,
  Users
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

type ApiJournal = {
  id: string;
  title: string;
  authors: string[];
  abstract?: string;
  year?: number | string;
  publisher?: string;
  source?: string;
  citations: number;
  url?: string;
  doi?: string;
};

export default function BookmarksPage() {
  const router = useRouter();
  const [savedJournals, setSavedJournals] = useState<ApiJournal[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const detailsRaw = localStorage.getItem("saved_refs_details");
      if (detailsRaw) {
        const details = JSON.parse(detailsRaw);
        setSavedJournals(Object.values(details));
      }
    } catch (err) {
      console.error("Gagal memuat bookmark:", err);
    }
    setIsLoaded(true);
  }, []);

  const handleRemove = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const updatedJournals = savedJournals.filter((j) => j.id !== id);
      setSavedJournals(updatedJournals);

      const detailsRaw = localStorage.getItem("saved_refs_details");
      if (detailsRaw) {
        const details = JSON.parse(detailsRaw);
        delete details[id];
        localStorage.setItem("saved_refs_details", JSON.stringify(details));
      }

      const savedRefsRaw = localStorage.getItem("saved_refs");
      if (savedRefsRaw) {
        const savedRefs = JSON.parse(savedRefsRaw);
        const updatedRefs = savedRefs.filter((refId: string) => refId !== id);
        localStorage.setItem("saved_refs", JSON.stringify(updatedRefs));
      }
    } catch (err) {
      console.error("Gagal menghapus bookmark:", err);
    }
  };

  const openJournal = (journal: ApiJournal) => {
    const url = journal.url || (journal.doi ? `https://doi.org/${journal.doi}` : null);
    if (url) window.open(url, "_blank");
  };

  if (!isLoaded) {
    return (
      <div className="flex h-full items-center justify-center bg-transparent">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white" />
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-transparent text-white pt-16">
      
      {/* HEADER BARU: Tanpa Background Panel & Tanpa Tombol Search */}
      <div className="px-6 py-8 shrink-0">
        <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2 drop-shadow-md">
          <Bookmark className="text-blue-400" /> Saved Bookmarks
        </h1>
        <p className="text-sm text-gray-300 mt-1 drop-shadow-sm">
          Kumpulan jurnal dan referensi yang telah Anda simpan.
        </p>
      </div>

      {/* KONTEN UTAMA */}
      <div className="flex-1 overflow-y-auto px-6 pb-6 scroll-area">
        {savedJournals.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center pb-20">
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-black/40 backdrop-blur-md border border-white/10 shadow-xl">
              <BookOpen size={32} className="text-gray-300" />
            </div>
            <h2 className="text-lg font-semibold mb-2 drop-shadow-md">Belum ada referensi tersimpan</h2>
            <p className="text-sm text-gray-300 max-w-sm mb-6 drop-shadow-sm">
              Anda belum menyimpan jurnal apapun. Cari jurnal menarik dan klik ikon bookmark untuk menyimpannya di sini.
            </p>
            <button
              onClick={() => router.push("/ai")}
              className="rounded-xl bg-white px-6 py-2.5 text-sm font-medium text-black transition-all hover:bg-gray-200 hover:scale-105 shadow-lg"
            >
              Mulai Cari Jurnal
            </button>
          </div>
        ) : (
          <div className="mx-auto max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-4">
            <AnimatePresence>
              {savedJournals.map((journal) => (
                <motion.div
                  key={journal.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => openJournal(journal)}
                  className="group relative flex flex-col justify-between rounded-2xl border border-white/10 bg-black/40 backdrop-blur-md p-5 transition-all hover:border-white/30 hover:bg-black/60 shadow-xl cursor-pointer"
                >
                  <div>
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <h3 className="font-semibold text-sm leading-snug line-clamp-2 group-hover:text-blue-400 transition-colors">
                        {journal.title}
                      </h3>
                      
                      <button
                        onClick={(e) => handleRemove(journal.id, e)}
                        className="shrink-0 p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-500/20 rounded-md transition-all opacity-0 group-hover:opacity-100"
                        title="Hapus dari simpanan"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div className="space-y-1.5 mb-4">
                      {journal.authors && journal.authors.length > 0 && (
                        <div className="flex items-center gap-2 text-[11px] text-gray-300">
                          <Users size={12} className="shrink-0" />
                          <span className="truncate">{journal.authors.join(", ")}</span>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-3 text-[11px] text-gray-300">
                        {journal.year && (
                          <span className="flex items-center gap-1">
                            <Calendar size={12} /> {journal.year}
                          </span>
                        )}
                        {(journal.publisher || journal.source) && (
                          <span className="flex items-center gap-1 truncate max-w-[150px]">
                            <Building2 size={12} /> {journal.publisher || journal.source}
                          </span>
                        )}
                      </div>
                    </div>

                    {journal.abstract && (
                      <div className="relative mb-4 pl-3 border-l-2 border-white/20">
                        <Quote size={10} className="absolute -left-1 -top-1 text-white/30" />
                        <p className="text-[11px] text-gray-400 line-clamp-2 italic">
                          {journal.abstract.replace(/<[^>]+>/g, '')}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between mt-auto pt-4 border-t border-white/10">
                    <span className="text-[10px] font-medium bg-white/10 px-2 py-0.5 rounded text-gray-300">
                      {journal.citations > 0 ? `${journal.citations} Citations` : "No Citations"}
                    </span>
                    <span className="flex items-center gap-1.5 text-[11px] font-medium text-blue-400 group-hover:text-blue-300">
                      Buka Jurnal <ExternalLink size={12} />
                    </span>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}