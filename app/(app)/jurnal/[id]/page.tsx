"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, BookOpen, Quote, ExternalLink, FileText, Loader2, Calendar, User } from "lucide-react";
import type { ApiJournal } from "../../ai/_lib";
import { searchJournals } from "@/lib/api";

export default function JournalDetailPage() {
  const params = useParams();
  const router = useRouter();
  
  const id = decodeURIComponent(params.id as string); 

  const [journal, setJournal] = useState<ApiJournal | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchJournal = async () => {
      const cachedData = sessionStorage.getItem(`journal_${id}`);
      
      if (cachedData) {
        try {
          setJournal(JSON.parse(cachedData));
          setLoading(false);
          return;
        } catch (err) {
          console.error("Gagal parse data jurnal:", err);
        }
      }

      try {
        const res = await searchJournals(id, "crossref", 1);
        
        if (res && res.items && res.items.length > 0) {
          const found = res.items.find((j) => j.id === id) || res.items[0];
          setJournal(found);
        }
      } catch (err) {
        console.error("Gagal fetch jurnal dari API:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchJournal();
  }, [id]);

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#faf9f6]">
        <Loader2 size={32} className="animate-spin text-stone-400" />
      </div>
    );
  }

  if (!journal) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-[#faf9f6] px-4 text-center">
        <BookOpen size={48} className="mb-4 text-stone-300" />
        <h1 className="text-2xl font-serif text-stone-800">Data Jurnal Tidak Ditemukan</h1>
        <p className="mt-2 text-sm text-stone-500">
          Silakan kembali dan cari jurnalnya lagi.
        </p>
        <button
          onClick={() => router.back()}
          className="mt-6 flex items-center gap-2 rounded-none bg-stone-800 px-6 py-2.5 text-sm font-medium text-white transition hover:bg-stone-700"
        >
          <ArrowLeft size={16} /> Kembali
        </button>
      </div>
    );
  }

  const cleanAbstract = journal.abstract?.replace(/<[^>]+>/g, "") || "Abstrak tidak tersedia.";

  return (
    <div className="min-h-screen w-full bg-[#faf9f6] text-stone-800">
      <div className="mx-auto flex w-full max-w-4xl flex-col px-4 py-12 sm:px-6 lg:px-8">
        
        {/* HEADER SECTION (Garis atas & Kategori) */}
        <div className="mb-12 border-t border-stone-300 pt-6">
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-800">
            {journal.source || "Journal Article"}
          </span>
        </div>

        {/* JUDUL & SUBJUDUL */}
        <h1 className="mb-4 font-serif text-4xl leading-tight text-stone-900 sm:text-5xl md:text-6xl text-balance">
          {journal.title}
        </h1>
        
        <p className="mb-10 font-serif text-lg italic text-stone-500">
          A deep dive into the research published by {journal.publisher || "Unknown Publisher"}.
        </p>

        {/* METADATA (Penulis & Tahun) */}
        <div className="mb-12 flex flex-wrap items-center gap-6 border-b border-stone-200 pb-8 text-sm text-stone-600">
          <div className="flex items-center gap-2">
            <User size={16} className="text-rose-800" />
            <span className="font-medium text-stone-800">{journal.authors?.join(", ") || "Anonim"}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar size={16} className="text-rose-800" />
            <span>{journal.year || "Tahun tidak diketahui"}</span>
          </div>
        </div>

        {/* GAMBAR HERO (Placeholder) */}
        <div className="mb-16 aspect-[21/9] w-full overflow-hidden bg-stone-200">
           {/* Karena API biasanya tidak menyediakan gambar, kita pakai placeholder yang estetik */}
           <img 
             src="https://images.unsplash.com/photo-1456324504439-367cee3b3c32?q=80&w=2070&auto=format&fit=crop" 
             alt="Journal Cover" 
             className="h-full w-full object-cover grayscale-[0.2] hover:grayscale-0 transition duration-700"
           />
        </div>

        {/* KONTEN UTAMA (Grid 2 Kolom) */}
        <div className="flex flex-col gap-12 md:flex-row">
          
          {/* KOLOM KIRI: ABSTRAK */}
          <div className="md:w-2/3">
            <h2 className="mb-6 font-serif text-2xl text-stone-900 border-b border-stone-200 pb-2 inline-block">
              Abstract
            </h2>
            <div className="prose prose-stone prose-lg max-w-none text-justify">
              <p className="font-serif leading-relaxed text-stone-700">
                {cleanAbstract}
              </p>
            </div>
          </div>

          {/* KOLOM KANAN: SIDEBAR (Info & Tombol) */}
          <div className="md:w-1/3 flex flex-col gap-8">
            
            {/* Kotak Sitasi */}
            <div className="bg-[#f3f1eb] p-6 border-l-2 border-rose-800">
              <div className="flex items-center gap-3 mb-2">
                <Quote size={18} className="text-rose-800" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">Citations</h3>
              </div>
              <p className="font-serif text-4xl text-stone-900">{journal.citations || 0}</p>
            </div>

            {/* Tombol Aksi */}
            <div className="flex flex-col gap-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Access Paper</h3>
              {journal.doi && (
                <a
                  href={`https://doi.org/${journal.doi}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between bg-stone-800 px-5 py-3 text-sm font-medium text-white transition hover:bg-stone-700 group"
                >
                  <span>View via DOI</span>
                  <ExternalLink size={16} className="group-hover:translate-x-1 transition-transform" />
                </a>
              )}
              {journal.url && (
                <a
                  href={journal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between border border-stone-300 bg-transparent px-5 py-3 text-sm font-medium text-stone-800 transition hover:bg-stone-100 group"
                >
                  <span>Original Source</span>
                  <ExternalLink size={16} className="group-hover:translate-x-1 transition-transform" />
                </a>
              )}
            </div>
          </div>

        </div>

        {/* FOOTER / NAVIGASI KEMBALI */}
        <div className="mt-20 flex items-center justify-between border-t border-stone-300 pt-8">
          <button
            onClick={() => router.back()}
            className="group flex items-center gap-2 text-sm font-medium text-stone-600 transition-colors hover:text-stone-900"
          >
            <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> 
            Kembali ke Pencarian
          </button>
          
          <span className="text-xs text-stone-400 font-serif italic">
            Journal Detail
          </span>
        </div>

      </div>
    </div>
  );
}