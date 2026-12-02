"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  Star,
  Download,
  Search,
  Package,
  Puzzle,
  ArrowRight,
} from "lucide-react";
import {
  EXTENSIONS_LIST,
  CATEGORIES,
  CATEGORY_LABEL,
  readInstalledMap,
  setExtensionInstalled,
  type Extension,
} from "../components/extensions-data";

/* ============================================================
   PAGE WRAPPER — Suspense (wajib untuk useSearchParams)
   ============================================================ */
export default function ExtensionsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full w-full items-center justify-center bg-transparent text-gray-400">
          Memuat…
        </div>
      }
    >
      <ExtensionsContent />
    </Suspense>
  );
}

/* ============================================================
   CONTENT
   ============================================================ */
function ExtensionsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [installedMap, setInstalledMap] = useState<Record<string, boolean>>({});
  const [activeCat, setActiveCat] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [showInstalledOnly, setShowInstalledOnly] = useState(false);

  /* ⚡ Google integration state */
  const [googleConnected, setGoogleConnected] = useState(false);
  const [googleChecking, setGoogleChecking] = useState(true);

  /* Load localStorage installed */
  useEffect(() => {
    setInstalledMap(readInstalledMap());
    const handler = () => setInstalledMap(readInstalledMap());
    window.addEventListener("extensions-updated", handler);
    return () => window.removeEventListener("extensions-updated", handler);
  }, []);

  /* ⚡ Cek status Google setiap mount + setiap balik dari OAuth */
  useEffect(() => {
    checkGoogleStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.get("connected")]);

  const checkGoogleStatus = async () => {
    setGoogleChecking(true);
    try {
      const res = await fetch("/api/google/status");
      const data = await res.json();
      setGoogleConnected(!!data.connected);
    } catch {
      setGoogleConnected(false);
    } finally {
      setGoogleChecking(false);
    }
  };

  const isInstalled = (id: string) =>
    id === "google-workspace" ? googleConnected : installedMap[id] === true;

  const handleToggleInstall = async (ext: Extension) => {
    /* ═══ Google OAuth extension ═══ */
    if (ext.integrationType === "oauth-google") {
      if (googleConnected) {
        if (!confirm("Putuskan koneksi Google Workspace?")) return;
        try {
          await fetch("/api/google/disconnect", { method: "POST" });
          setGoogleConnected(false);
        } catch (err) {
          alert("Gagal putuskan: " + err);
        }
      } else {
        /* Trigger OAuth — full redirect biar bisa callback */
        window.location.href = "/api/google/connect";
      }
      return;
    }

    /* ═══ Extension biasa ═══ */
    const next = !isInstalled(ext.id);
    setExtensionInstalled(ext.id, next);
    setInstalledMap(readInstalledMap());
  };

  const filtered: Extension[] = EXTENSIONS_LIST.filter((ext) => {
    if (showInstalledOnly && !isInstalled(ext.id)) return false;
    if (activeCat !== "all" && ext.category !== activeCat) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        ext.name.toLowerCase().includes(q) ||
        ext.description.toLowerCase().includes(q) ||
        ext.author.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const installedCount = EXTENSIONS_LIST.filter((e) =>
    isInstalled(e.id)
  ).length;

  /* ⚡ Toast sukses setelah balik dari Google */
  const justConnected = searchParams.get("connected") === "google";

  return (
    <div className="flex h-full w-full flex-col overflow-y-auto text-gray-100 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.2)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/20 hover:[&::-webkit-scrollbar-thumb]:bg-white/40">
      <div className="mx-auto w-full max-w-[1400px] px-8 py-10 lg:px-14">
        {/* ⚡ Success banner */}
        {justConnected && googleConnected && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] px-4 py-3 backdrop-blur-md">
            <Check size={16} className="shrink-0 text-emerald-400" strokeWidth={3} />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-emerald-300">
                Google Workspace berhasil terhubung
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-200/70">
                Sekarang kamu bisa buat dokumen AI yang tersimpan otomatis di Google Drive.
              </p>
            </div>
            <button
              onClick={() => router.replace("/notebook/extensions")}
              className="text-[11px] font-medium text-emerald-300 hover:text-emerald-200"
            >
              Tutup
            </button>
          </div>
        )}

        {/* HEADER */}
        <header className="mb-10 flex flex-wrap items-start justify-between gap-6 border-b border-white/10 pb-8">
          <div>
            <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.3em] text-gray-400">
              Leeyah · Extensions
            </p>
            <h1 className="text-5xl font-bold leading-tight tracking-tighter text-white sm:text-6xl">
              Extensions
            </h1>
            <p className="mt-3 max-w-lg text-[13px] leading-relaxed text-gray-400">
              Perluas kemampuan Leeyah dengan ekstensi dari komunitas dan tim
              internal. Hubungkan Google Workspace, cari referensi, dan lainnya.
            </p>
          </div>

          <div className="flex gap-6">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-gray-400">
                Total
              </p>
              <p className="mt-1 text-3xl font-bold tracking-tight text-white">
                {EXTENSIONS_LIST.length}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-gray-400">
                Terpasang
              </p>
              <p className="mt-1 text-3xl font-bold tracking-tight text-emerald-400">
                {installedCount}
              </p>
            </div>
          </div>
        </header>

        {/* TOOLBAR */}
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1 sm:max-w-md">
            <Search
              size={14}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari extension..."
              className="w-full rounded-full border border-white/20 bg-black/40 py-2.5 pl-10 pr-4 text-[12px] text-white placeholder-gray-500 outline-none backdrop-blur-md transition-colors focus:border-white/40 focus:bg-black/60"
            />
          </div>

          <button
            onClick={() => setShowInstalledOnly((v) => !v)}
            className={`flex items-center gap-1.5 rounded-full border px-4 py-2 text-[10px] font-medium uppercase tracking-[0.15em] transition-all backdrop-blur-md ${
              showInstalledOnly
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                : "border-white/20 bg-white/5 text-gray-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Check size={11} strokeWidth={3} />
            Terpasang
          </button>
        </div>

        {/* CATEGORY TABS */}
        <div className="mb-10 flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCat(cat.id)}
              className={`rounded-full border px-4 py-1.5 text-[10px] font-medium uppercase tracking-[0.15em] transition-all backdrop-blur-md ${
                activeCat === cat.id
                  ? "border-white bg-white text-gray-900"
                  : "border-white/20 bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* GRID */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/20 bg-black/30 py-20 text-center backdrop-blur-md">
            <Puzzle size={36} className="mx-auto mb-4 text-gray-500" />
            <p className="text-sm font-medium text-gray-300">
              Tidak ada extension yang cocok
            </p>
            <p className="mt-1 text-[11px] text-gray-500">
              Coba ubah filter kategori atau kata kunci
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((ext, index) => (
              <ExtensionCard
                key={ext.id}
                ext={ext}
                index={index}
                installed={isInstalled(ext.id)}
                loading={ext.integrationType === "oauth-google" && googleChecking}
                onToggleInstall={() => handleToggleInstall(ext)}
                onOpen={() => router.push(`/notebook/extensions/${ext.id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   EXTENSION CARD
   ============================================================ */
function ExtensionCard({
  ext,
  index,
  installed,
  loading,
  onToggleInstall,
  onOpen,
}: {
  ext: Extension;
  index: number;
  installed: boolean;
  loading?: boolean;
  onToggleInstall: () => void;
  onOpen: () => void;
}) {
  const Icon = ext.icon;
  const isGoogle = ext.integrationType === "oauth-google";

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-white/20 bg-black/30 backdrop-blur-md transition-all hover:border-white/30 hover:bg-black/40 shadow-lg">
      <div className="flex items-center justify-between px-5 pt-5">
        <span className="font-mono text-[10px] tracking-widest text-gray-500">
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className="rounded-full border border-white/20 bg-white/5 px-2.5 py-0.5 text-[9px] font-medium uppercase tracking-[0.15em] text-gray-300">
          {CATEGORY_LABEL[ext.category]}
        </span>
      </div>

      <button
        type="button"
        onClick={onOpen}
        className="flex items-center gap-3 px-5 pt-5 text-left"
      >
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/5 text-white transition-all group-hover:border-white/30 group-hover:bg-white/10">
          <Icon size={22} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate text-xl font-semibold tracking-tight text-white">
              {ext.name}
            </h3>
            {installed && (
              <Check
                size={12}
                className="shrink-0 text-emerald-400"
                strokeWidth={3}
              />
            )}
          </div>
          <p className="truncate text-[11px] text-gray-400">by {ext.author}</p>
        </div>
      </button>

      <p className="line-clamp-3 px-5 pt-4 text-[12.5px] leading-relaxed text-gray-300">
        {ext.description}
      </p>

      <div className="mt-5 flex items-center gap-4 border-t border-white/10 px-5 py-3 text-[11px] text-gray-400">
        <span className="flex items-center gap-1">
          <Star size={11} className="fill-amber-400 text-amber-400" />
          {ext.rating}
        </span>
        <span className="flex items-center gap-1">
          <Download size={11} />
          {ext.downloads}
        </span>
        <span className="ml-auto font-mono text-[10px] tracking-wide">
          v{ext.version}
        </span>
      </div>

      <div className="flex items-center gap-2 border-t border-white/10 px-5 py-4">
        <button
          type="button"
          onClick={onToggleInstall}
          disabled={loading}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-[10px] font-bold uppercase tracking-[0.15em] transition-all disabled:opacity-50 ${
            installed
              ? "border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20"
              : "bg-white text-gray-900 hover:bg-gray-200"
          }`}
        >
          {loading ? (
            "Memeriksa…"
          ) : installed ? (
            <>
              <Check size={11} strokeWidth={3} />
              Terpasang
            </>
          ) : (
            <>
              <Package size={11} />
              {isGoogle ? "Hubungkan" : "Pasang"}
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onOpen}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/5 text-gray-300 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="Lihat detail"
        >
          <ArrowRight size={13} />
        </button>
      </div>
    </div>
  );
}