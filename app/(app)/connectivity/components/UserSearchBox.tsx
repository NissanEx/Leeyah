"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  UserPlus,
  Loader2,
  X,
  Check,
  Clock,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { sendConnectionRequest } from "@/lib/connectivity";
import { useUser } from "@/lib/hooks/useUser";

type Profile = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  institution: string | null;
  city: string | null;
  country: string | null;
};

type ConnStatus = "idle" | "pending" | "accepted";

export default function UserSearchBox({
  onSent,
  refreshKey = 0,
}: {
  onSent?: () => void;
  refreshKey?: number;
}) {
  const supabase = useMemo(() => createClient(), []);
  const { user: me } = useUser();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMap, setStatusMap] = useState<Record<string, ConnStatus>>({});
  const [sendingId, setSendingId] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const loadConnections = useCallback(async () => {
    if (!me?.id) return;
    try {
      const { data } = await supabase
        .from("connections")
        .select("requester_id, addressee_id, status")
        .or(`requester_id.eq.${me.id},addressee_id.eq.${me.id}`);

      const map: Record<string, ConnStatus> = {};
      (data ?? []).forEach((c) => {
        const other = c.requester_id === me.id ? c.addressee_id : c.requester_id;
        map[other] = c.status === "accepted" ? "accepted" : "pending";
      });
      setStatusMap(map);
    } catch (err) {
      console.warn("[UserSearchBox] load connections error:", err);
    }
  }, [me?.id, supabase]);

  useEffect(() => {
    if (!me?.id) return;
    const channelName = `user-search-conn-${Math.random().toString(36).slice(2, 10)}`;
    const channel = supabase
      .channel(channelName)
      .on("postgres_changes", { event: "*", schema: "public", table: "connections" }, (payload) => {
          const row: any = payload.new ?? payload.old;
          if (!row) return;
          if (row.requester_id !== me.id && row.addressee_id !== me.id) return;
          const other = row.requester_id === me.id ? row.addressee_id : row.requester_id;

          if (payload.eventType === "DELETE") {
            setStatusMap((prev) => { const next = { ...prev }; delete next[other]; return next; });
          } else if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
            setStatusMap((prev) => ({ ...prev, [other]: row.status === "accepted" ? "accepted" : "pending" }));
          }
        }
      ).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [me?.id, supabase]);

  const search = useCallback(async (q: string) => {
      if (!me?.id) return;
      setLoading(true);
      try {
        let qb = supabase.from("profiles").select("id, full_name, avatar_url, institution, city, country").neq("id", me.id).order("full_name", { ascending: true }).limit(20);
        const trimmed = q.trim();
        if (trimmed) {
          qb = qb.or(`full_name.ilike.%${trimmed}%,institution.ilike.%${trimmed}%,city.ilike.%${trimmed}%,country.ilike.%${trimmed}%`);
        }
        const { data, error } = await qb;
        if (error) throw error;
        setResults((data ?? []) as Profile[]);
      } catch (err) { console.error("[UserSearchBox] search error:", err); } 
      finally { setLoading(false); }
    }, [me?.id, supabase]
  );

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => search(query), 300);
    return () => clearTimeout(t);
  }, [query, open, search]);

  useEffect(() => { if (open) loadConnections(); }, [open, loadConnections]);
  useEffect(() => { loadConnections(); }, [refreshKey, loadConnections]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);

  const handleConnect = async (userId: string) => {
    setSendingId(userId);
    try {
      await sendConnectionRequest(userId);
      setStatusMap((prev) => ({ ...prev, [userId]: "pending" }));
      onSent?.();
    } catch (err: any) {
      alert("Gagal: " + (err?.message || "Unknown"));
    } finally { setSendingId(null); }
  };

  return (
    <div ref={wrapRef} className="relative">
      
      {/* 
        PERBAIKAN TOMBOL TRIGGER:
        - Hapus bg-white dan text-black.
        - Hanya ganti warna teks menjadi putih dan icon menebal saat di klik (open).
      */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Cari orang"
        className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all ${
          open 
            ? "text-white" // Hanya teks/ikon yang berubah terang
            : "text-gray-300 hover:bg-white/10 hover:text-white"
        }`}
        title="Cari Orang"
      >
        {/* Ikon menebal (strokeWidth=3) saat terbuka, tipis (strokeWidth=2) saat tertutup */}
        <Users size={20} strokeWidth={open ? 3 : 2} />
      </button>

      {/* DROPDOWN MENU */}
      {open && (
        <div className="fixed inset-x-3 top-16 z-[60] overflow-hidden rounded-2xl bg-[#1C1F26]/95 shadow-2xl backdrop-blur-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-3 sm:w-80">
          
          <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2.5">
            <Search size={14} className="shrink-0 text-gray-400" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama, institusi, kota..."
              className="w-full bg-transparent text-xs text-white placeholder-gray-400 outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="shrink-0 text-gray-400 hover:text-white transition-colors"
                aria-label="Bersihkan"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <div 
            className="max-h-[min(340px,60vh)] overflow-y-auto
              [&::-webkit-scrollbar]:w-1.5 
              [&::-webkit-scrollbar-track]:bg-transparent 
              [&::-webkit-scrollbar-thumb]:bg-white/20 
              [&::-webkit-scrollbar-thumb]:rounded-full
              hover:[&::-webkit-scrollbar-thumb]:bg-white/40"
          >
            {loading && results.length === 0 ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 size={16} className="animate-spin text-gray-400" />
              </div>
            ) : results.length === 0 ? (
              <div className="px-3 py-8 text-center">
                <p className="text-[11px] text-gray-400">
                  {query ? "Tidak ada pengguna ditemukan" : "Ketik untuk mencari pengguna"}
                </p>
              </div>
            ) : (
              results.map((u) => {
                const name = u.full_name || "Tanpa nama";
                const initials = name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
                const sub = u.institution || [u.city, u.country].filter(Boolean).join(", ") || "Independen";
                const status = statusMap[u.id] ?? "idle";
                const sending = sendingId === u.id;

                return (
                  <div
                    key={u.id}
                    className="flex items-center gap-2.5 border-b border-white/5 px-3 py-2.5 last:border-b-0 hover:bg-white/5 transition-colors"
                  >
                    {u.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={u.avatar_url}
                        alt={name}
                        className="h-9 w-9 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-[10px] font-bold text-white">
                        {initials}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-gray-100">
                        {name}
                      </p>
                      <p className="truncate text-[10px] text-gray-400">
                        {sub}
                      </p>
                    </div>

                    {status === "accepted" ? (
                      <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-1 text-[10px] font-bold text-emerald-400">
                        <Check size={10} strokeWidth={3} />
                        Terhubung
                      </span>
                    ) : status === "pending" ? (
                      <span className="flex shrink-0 items-center gap-1 rounded-full bg-amber-500/20 px-2 py-1 text-[10px] font-bold text-amber-400">
                        <Clock size={10} strokeWidth={3} />
                        Pending
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleConnect(u.id)}
                        disabled={sending}
                        className="flex shrink-0 items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold text-white transition-colors hover:bg-white/25 disabled:opacity-50"
                      >
                        {sending ? (
                          <Loader2 size={10} className="animate-spin" />
                        ) : (
                          <UserPlus size={10} strokeWidth={3} />
                        )}
                        Tambah
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}