"use client";

import { useEffect, useRef, useState } from "react";
import { Search, Loader2, X, BookOpen, ArrowRight, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// 👇 1. IMPORT TIPE DATA DARI _lib.ts YANG ADA DI FOLDER AI
import type { ApiJournal, UserResult } from "../ai/_lib";

// 👇 2. IMPORT FUNGSI PENCARIAN (Sesuaikan path @/lib/api dengan project Anda)
import { searchJournals } from "@/lib/api";

export default function HeaderSearch({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const supabase = createClient();

  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  
  // State menggunakan tipe data dari _lib.ts
  const [journals, setJournals] = useState<ApiJournal[]>([]);
  const [users, setUsers] = useState<UserResult[]>([]);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // ============================================================
  // FUNGSI PENCARIAN JURNAL & ORANG
  // ============================================================
  useEffect(() => {
    if (!query.trim()) {
      setJournals([]);
      setUsers([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        // Panggil API Jurnal
        const journalRes = await searchJournals(query.trim(), "crossref", 3);
        
        // Panggil API Profil Orang (Supabase)
        const { data: peopleData } = await supabase
          .from("profiles")
          .select("id, full_name, institution, avatar_url")
          .ilike("full_name", `%${query}%`)
          .limit(3);

        setJournals(journalRes.items || []);
        setUsers((peopleData as UserResult[]) || []);

      } catch (err) {
        console.error("[HeaderSearch] Fetch error:", err);
      } finally {
        setIsSearching(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [query, supabase]);

  const hasResults = journals.length > 0 || users.length > 0;

  return (
    <div ref={wrapperRef} className="relative w-full max-w-[500px] animate-in fade-in zoom-in-95 duration-200">
      
      {/* INPUT SEARCH BAR */}
      <div className="flex h-11 w-full items-center gap-2 overflow-hidden rounded-xl border border-white/20 bg-[#1C1F26]/95 px-4 shadow-2xl backdrop-blur-md transition-colors focus-within:border-white/40">
        <Search size={18} className="shrink-0 text-gray-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari jurnal, peneliti, atau dokumen..."
          className="w-full bg-transparent text-[14px] text-white placeholder-gray-400 outline-none"
        />
        {isSearching && <Loader2 size={16} className="animate-spin text-gray-400" />}
        {query && !isSearching && (
          <button
            onClick={() => setQuery("")}
            className="shrink-0 rounded-full p-1 text-gray-400 hover:bg-white/10 hover:text-white"
          >
            <X size={14} />
          </button>
        )}
        <button onClick={onClose} className="ml-1 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-gray-400 hover:text-white">
          ESC
        </button>
      </div>

      {/* PANEL HASIL PENCARIAN */}
      {query.trim() && (
        <div className="absolute left-0 right-0 top-full mt-3 overflow-hidden rounded-2xl border border-white/10 bg-[#1C1F26]/95 shadow-2xl backdrop-blur-xl z-50">
          <div className="p-2 max-h-[400px] overflow-y-auto [scrollbar-width:thin]">
            
            {isSearching && !hasResults && (
              <div className="flex items-center justify-center gap-2 py-8 text-gray-400">
                <Loader2 size={16} className="animate-spin" />
                <span className="text-xs">Mencari "{query}"...</span>
              </div>
            )}

            {!isSearching && !hasResults && (
               <div className="py-8 text-center text-xs text-gray-400">
                  Tidak ada hasil untuk "{query}"
               </div>
            )}

            {/* HASIL JURNAL */}
            {journals.length > 0 && (
              <div className="mb-2">
                <p className="px-2 pt-1 pb-1 text-[10px] font-bold text-gray-500 uppercase tracking-wider">Jurnal</p>
                {journals.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => { 
                      // Sesuaikan route detail jurnal Anda
                      router.push(`/jurnal/${item.id}`); 
                      onClose(); 
                    }}
                    className="group flex w-full items-center gap-3 rounded-xl p-2 hover:bg-white/5 text-left transition-colors"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/20 text-violet-300">
                      <BookOpen size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-white">{item.title}</p>
                      <p className="truncate text-[11px] text-gray-400">
                        {item.authors?.slice(0, 2).join(", ") || "Anonim"} {item.year ? `· ${item.year}` : ""}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* HASIL ORANG */}
            {users.length > 0 && (
              <div>
                <p className="px-2 pt-2 pb-1 text-[10px] font-bold text-gray-500 uppercase tracking-wider">Peneliti</p>
                {users.map((user) => (
                  <button
                    key={user.id}
                    onClick={() => { 
                      router.push(`/profile`); // Sesuaikan route profil
                      onClose(); 
                    }}
                    className="group flex w-full items-center gap-3 rounded-xl p-2 hover:bg-white/5 text-left transition-colors"
                  >
                    {user.avatar_url ? (
                      <img src={user.avatar_url} alt={user.full_name || ""} className="h-9 w-9 rounded-full object-cover" />
                    ) : (
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                        <User size={16} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-white">{user.full_name || "Tanpa Nama"}</p>
                      <p className="truncate text-[11px] text-gray-400">{user.institution || "Independen"}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
}