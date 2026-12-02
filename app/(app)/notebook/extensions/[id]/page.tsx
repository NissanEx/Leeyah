"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ArrowLeft, Star, Download, Package, Check } from "lucide-react";
import {
  EXTENSIONS_DATA,
  FALLBACK_EXTENSION,
  CATEGORY_LABEL,
  readInstalledMap,
  setExtensionInstalled,
  type Extension,
} from "../../components/extensions-data";

/* ============================================================
   PAGE WRAPPER — Suspense (wajib untuk useSearchParams)
   ============================================================ */
export default function ExtensionDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full w-full items-center justify-center bg-transparent text-gray-400">
          Memuat…
        </div>
      }
    >
      <ExtensionDetailContent />
    </Suspense>
  );
}

/* ============================================================
   CONTENT
   ============================================================ */
function ExtensionDetailContent() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const id = (params?.id as string) || "";

  const ext: Extension = EXTENSIONS_DATA[id] || FALLBACK_EXTENSION;
  const Icon = ext.icon;

  const isGoogle = ext.integrationType === "oauth-google";
  const justConnected = searchParams.get("connected") === "google";

  /* ═══ State ═══ */
  const [installed, setInstalled] = useState(false);
  const [googleConnected, setGoogleConnected] = useState(false);
  const [googleChecking, setGoogleChecking] = useState(false);

  /* ═══ Extension biasa: read dari localStorage ═══ */
  useEffect(() => {
    if (isGoogle) return;

    const map = readInstalledMap();
    setInstalled(map[ext.id] === true);

    const handler = () => {
      const m = readInstalledMap();
      setInstalled(m[ext.id] === true);
    };
    window.addEventListener("extensions-updated", handler);
    return () => window.removeEventListener("extensions-updated", handler);
  }, [ext.id, isGoogle]);

  /* ═══ Extension Google: cek status dari server ═══ */
  useEffect(() => {
    if (!isGoogle) return;

    let cancelled = false;
    setGoogleChecking(true);

    fetch("/api/google/status")
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setGoogleConnected(!!d.connected);
      })
      .catch(() => {
        if (!cancelled) setGoogleConnected(false);
      })
      .finally(() => {
        if (!cancelled) setGoogleChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isGoogle]);

  /* ═══ Action ═══ */
  const handleToggle = async () => {
    if (isGoogle) {
      if (googleConnected) {
        if (!confirm("Putuskan koneksi Google Workspace?")) return;
        try {
          await fetch("/api/google/disconnect", { method: "POST" });
          setGoogleConnected(false);
        } catch (err) {
          alert("Gagal putuskan: " + err);
        }
      } else {
        window.location.href = "/api/google/connect";
      }
      return;
    }

    setExtensionInstalled(ext.id, !installed);
  };

  const effectiveInstalled = isGoogle ? googleConnected : installed;

  const related: Extension[] = Object.values(EXTENSIONS_DATA)
    .filter((e) => e.id !== ext.id)
    .slice(0, 3);

  return (
    <div className="flex h-full w-full flex-col overflow-y-auto text-gray-100 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.2)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/20 hover:[&::-webkit-scrollbar-thumb]:bg-white/40">
      <div className="mx-auto w-full max-w-[1400px] px-8 py-10 lg:px-14">
        {/* ⚡ SUCCESS BANNER setelah OAuth */}
        {justConnected && isGoogle && googleConnected && (
          <div className="mb-8 flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] px-4 py-3 backdrop-blur-md">
            <Check
              size={16}
              className="mt-0.5 shrink-0 text-emerald-400"
              strokeWidth={3}
            />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-emerald-300">
                Google Workspace berhasil terhubung
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-200/70">
                Sekarang kamu bisa buat dokumen AI yang tersimpan otomatis di
                Google Drive.
              </p>
            </div>
            <button
              onClick={() =>
                router.replace(`/notebook/extensions/${ext.id}`)
              }
              className="shrink-0 text-[11px] font-medium text-emerald-300 hover:text-emerald-200"
            >
              Tutup
            </button>
          </div>
        )}

        {/* TOP NAV */}
        <header className="mb-16 flex items-center justify-between gap-6 border-b border-white/10 pb-6">
          <button
            onClick={() => router.push("/notebook/extensions")}
            className="group flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.25em] text-gray-400 transition-colors hover:text-white"
          >
            <ArrowLeft
              size={12}
              className="transition-transform group-hover:-translate-x-0.5"
            />
            Back
          </button>

          <div className="flex items-center gap-3">
            <span className="text-[10px] font-medium uppercase tracking-[0.25em] text-gray-400">
              Leeyah
            </span>
            <span className="text-[10px] text-gray-600">·</span>
            <span className="text-[10px] font-medium uppercase tracking-[0.25em] text-gray-400">
              Extensions
            </span>
          </div>

          <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.25em] text-gray-400">
            <span>{CATEGORY_LABEL[ext.category]}</span>
            <span className="text-gray-600">·</span>
            <span>v{ext.version}</span>
          </div>
        </header>

        {/* MAIN GRID */}
        <div className="grid grid-cols-1 gap-16 lg:grid-cols-[1fr_320px]">
          {/* LEFT */}
          <div>
            <div className="mb-6 flex items-baseline gap-8">
              <span className="font-mono text-[11px] tracking-widest text-gray-500">
                01
              </span>
              <span className="text-[10px] font-medium uppercase tracking-[0.3em] text-gray-500">
                {CATEGORY_LABEL[ext.category]}
              </span>
            </div>

            <h1 className="mb-12 text-[64px] font-bold leading-[0.95] tracking-tighter text-white sm:text-[88px] lg:text-[110px]">
              {ext.name}
            </h1>

            <div className="mb-16 grid grid-cols-1 gap-10 md:grid-cols-[280px_1fr]">
              <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-black/30 backdrop-blur-md">
                <div
                  className={`flex h-24 w-24 items-center justify-center rounded-3xl ${ext.color} shadow-lg`}
                >
                  <Icon size={48} />
                </div>
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
                  <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-gray-400">
                    {ext.author}
                  </span>
                  <span className="font-mono text-[10px] text-gray-500">
                    {ext.size}
                  </span>
                </div>
              </div>

              <div className="flex flex-col justify-center">
                <p className="mb-3 text-2xl font-medium leading-snug text-gray-200">
                  {ext.description}
                </p>
                <p className="mb-8 max-w-md text-[13px] leading-[1.8] text-gray-400">
                  {ext.longDescription}
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={handleToggle}
                    disabled={googleChecking}
                    className={`group inline-flex items-center gap-3 px-6 py-3 text-[10px] font-bold uppercase tracking-[0.25em] transition-all hover:gap-4 disabled:cursor-wait disabled:opacity-50 ${
                      effectiveInstalled
                        ? "border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-lg"
                        : "bg-white text-gray-900 hover:bg-gray-200 rounded-lg"
                    }`}
                  >
                    {googleChecking ? (
                      "Memeriksa…"
                    ) : effectiveInstalled ? (
                      <>
                        <Check size={12} strokeWidth={3} />
                        Terpasang
                      </>
                    ) : (
                      <>
                        <Package size={12} />
                        {isGoogle ? "Hubungkan Google" : "Install Extension"}
                      </>
                    )}
                  </button>

                  <button className="rounded-lg border border-white/20 bg-white/5 px-5 py-3 text-[10px] font-bold uppercase tracking-[0.25em] text-gray-300 transition-colors hover:bg-white/10 hover:text-white">
                    Documentation
                  </button>
                </div>
              </div>
            </div>

            {ext.features.length > 0 && (
              <section className="mb-16">
                <div className="mb-8 flex items-baseline gap-8">
                  <span className="font-mono text-[11px] tracking-widest text-gray-500">
                    02
                  </span>
                  <span className="text-[10px] font-medium uppercase tracking-[0.3em] text-gray-500">
                    What it does
                  </span>
                </div>

                <h2 className="mb-12 text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
                  Features
                </h2>
                <div className="grid grid-cols-1 gap-x-12 gap-y-6 md:grid-cols-2">
                  {ext.features.map((feat: string, i: number) => (
                    <div key={feat} className="flex gap-5">
                      <span className="pt-1 font-mono text-[11px] tracking-widest text-gray-600">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <p className="text-[13px] leading-relaxed text-gray-300">
                        {feat}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {ext.changelog.length > 0 && (
              <section className="mb-16">
                <div className="mb-8 flex items-baseline gap-8">
                  <span className="font-mono text-[11px] tracking-widest text-gray-500">
                    03
                  </span>
                  <span className="text-[10px] font-medium uppercase tracking-[0.3em] text-gray-500">
                    What&apos;s new
                  </span>
                </div>

                <h2 className="mb-8 text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
                  Changelog
                </h2>
                <ol className="space-y-8 border-l border-white/10 pl-6">
                  {ext.changelog.map(
                    (
                      log: { version: string; date: string; note: string },
                      i: number
                    ) => (
                      <li key={log.version} className="relative">
                        <span
                          className={`absolute -left-[31px] flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-bold ${
                            i === 0
                              ? "border-white/30 bg-white text-gray-900"
                              : "border-white/10 bg-[#1C1F26] text-gray-500"
                          }`}
                        >
                          {i === 0 ? "•" : ""}
                        </span>
                        <div className="flex flex-wrap items-baseline gap-3">
                          <span className="font-mono text-[12px] font-semibold text-white">
                            v{log.version}
                          </span>
                          <span className="text-[10px] uppercase tracking-[0.2em] text-gray-500">
                            {log.date}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[13px] leading-relaxed text-gray-400">
                          {log.note}
                        </p>
                      </li>
                    )
                  )}
                </ol>
              </section>
            )}
          </div>

          {/* RIGHT SIDEBAR */}
          <aside className="flex flex-col gap-10">
            <div className="rounded-xl border border-white/20 bg-black/30 p-5 backdrop-blur-md shadow-lg">
              <p className="mb-5 text-[10px] font-bold uppercase tracking-[0.25em] text-gray-400">
                Extension Info
              </p>

              <div className="space-y-4">
                <MetaRow label="Author" value={ext.author} />
                <MetaRow label="Version" value={`v${ext.version}`} />
                <MetaRow
                  label="Category"
                  value={CATEGORY_LABEL[ext.category]}
                />
                <MetaRow label="Size" value={ext.size} />
                <MetaRow label="Updated" value={ext.lastUpdate} />
                <MetaRow
                  label="Rating"
                  value={
                    <span className="flex items-center gap-1 text-gray-200">
                      <Star
                        size={11}
                        className="fill-amber-400 text-amber-400"
                      />
                      {ext.rating} ({ext.reviews})
                    </span>
                  }
                />
                <MetaRow
                  label="Downloads"
                  value={
                    <span className="flex items-center gap-1 text-gray-200">
                      <Download size={11} className="text-gray-400" />
                      {ext.downloads}
                    </span>
                  }
                />
              </div>

              <div className="mt-6 border-t border-white/10 pt-5">
                <button
                  onClick={handleToggle}
                  disabled={googleChecking}
                  className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.2em] transition-colors disabled:cursor-wait disabled:opacity-50 ${
                    effectiveInstalled
                      ? "border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                      : "bg-white text-gray-900 hover:bg-gray-200"
                  }`}
                >
                  {googleChecking ? (
                    "Memeriksa…"
                  ) : effectiveInstalled ? (
                    <>
                      <Check size={11} strokeWidth={3} />
                      Terpasang
                    </>
                  ) : (
                    <>
                      <Package size={11} />
                      {isGoogle ? "Hubungkan" : "Install"}
                    </>
                  )}
                </button>
              </div>
            </div>

            {related.length > 0 && (
              <div>
                <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-gray-400">
                    Related
                  </span>
                </div>

                <div className="flex flex-col">
                  {related.map(
                    (rel: Extension, i: number, arr: Extension[]) => {
                      const RelIcon = rel.icon;
                      return (
                        <button
                          key={rel.id}
                          onClick={() =>
                            router.push(`/notebook/extensions/${rel.id}`)
                          }
                          className={`group flex items-center gap-3 py-3 text-left transition-colors hover:bg-white/[0.02] ${
                            i !== arr.length - 1
                              ? "border-b border-white/5"
                              : ""
                          }`}
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/5 text-gray-400 transition-colors group-hover:border-white/30 group-hover:text-white">
                            <RelIcon size={15} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[14px] font-medium tracking-tight text-gray-100">
                              {rel.name}
                            </p>
                            <p className="text-[10px] uppercase tracking-[0.15em] text-gray-500">
                              {CATEGORY_LABEL[rel.category]}
                            </p>
                          </div>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>
            )}

            <div className="border-t border-white/10 pt-6">
              <p className="text-[10px] uppercase tracking-[0.25em] text-gray-500">
                {effectiveInstalled ? "Aktif" : "Tersedia"}
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-white">
                {effectiveInstalled ? "Installed" : "Not installed"}
              </p>
            </div>
          </aside>
        </div>

        <footer className="mt-24 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-[10px] uppercase tracking-[0.25em] text-gray-500">
          <span>01</span>
          <span>Designed by Leeyah</span>
          <span>{new Date().getFullYear()}</span>
        </footer>
      </div>
    </div>
  );
}

/* ============================================================
   META ROW
   ============================================================ */
function MetaRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-[11px]">
      <span className="text-gray-400">{label}</span>
      <span className="truncate font-medium text-gray-200">{value}</span>
    </div>
  );
}