"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { X, Star, Download, Check, Loader2 } from "lucide-react";
import {
  initialExtensions,
  readInstalledMap,
  setExtensionInstalled,
  type Extension,
} from "../../components/extensions-data";

export default function ExtensionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [extension, setExtension] = useState<Extension | null>(null);
  const [mounted, setMounted] = useState(false);
  const [toggling, setToggling] = useState(false);

  /* ============================================================
     LOAD EXTENSION DATA
     ============================================================ */
  useEffect(() => {
    const base = initialExtensions.find((e) => e.id === id);
    if (!base) {
      setMounted(true);
      return;
    }
    const timer = setTimeout(() => {
      const map = readInstalledMap();
      setExtension({ ...base, installed: map[base.id] ?? base.installed });
      setMounted(true);
    }, 150);

    return () => clearTimeout(timer);
  }, [id]);

  /* ============================================================
     ESCAPE KEY — close panel
     ============================================================ */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        router.push("/notebook/extensions");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [router]);

  /* ============================================================
     TOGGLE INSTALL/UNINSTALL
     ============================================================ */
  const handleToggle = async () => {
    if (!extension || toggling) return;
    const next = !extension.installed;

    setToggling(true);
    setExtension((prev) => (prev ? { ...prev, installed: next } : prev));

    try {
      await new Promise((r) => setTimeout(r, 400));

      setExtensionInstalled(extension.id, next);
      if (extension.featureKey) {
        setExtensionInstalled(extension.featureKey, next);
      }

      /* Dispatch event untuk update panel di layout */
      window.dispatchEvent(
        new CustomEvent("extensions-updated", {
          detail: { id: extension.id, installed: next },
        })
      );
    } catch (err) {
      setExtension((prev) => (prev ? { ...prev, installed: !next } : prev));
      alert("Gagal menyimpan perubahan.");
    } finally {
      setToggling(false);
    }
  };

  const closePanel = () => router.push("/notebook/extensions");

  /* ============================================================
     LOADING SKELETON
     ============================================================ */
  if (!mounted) {
    return (
      <div className="flex h-full min-h-0 flex-col bg-white md:rounded-2xl md:border md:border-gray-100 md:bg-white md:shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
        <div className="relative shrink-0">
          <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-gray-300 md:hidden" />
        </div>

        <div className="flex flex-1 flex-col p-6">
          <div className="flex items-start gap-4">
            <div className="h-16 w-16 shrink-0 animate-pulse rounded-2xl bg-gray-200" />
            <div className="min-w-0 flex-1">
              <div className="h-6 w-2/3 animate-pulse rounded bg-gray-200" />
              <div className="mt-2 h-3 w-1/3 animate-pulse rounded bg-gray-100" />
              <div className="mt-3 flex items-center gap-3">
                <div className="h-3 w-16 animate-pulse rounded bg-gray-100" />
                <div className="h-3 w-24 animate-pulse rounded bg-gray-100" />
                <div className="h-3 w-12 animate-pulse rounded bg-gray-100" />
              </div>
            </div>
          </div>

          <div className="mt-6 h-9 w-28 animate-pulse rounded-lg bg-gray-200" />

          <div className="mt-6 space-y-2 border-t border-gray-100 pt-6">
            <div className="h-3 w-20 animate-pulse rounded bg-gray-200" />
            <div className="h-3 w-full animate-pulse rounded bg-gray-100" />
            <div className="h-3 w-full animate-pulse rounded bg-gray-100" />
            <div className="h-3 w-3/4 animate-pulse rounded bg-gray-100" />
          </div>

          <div className="mt-6 space-y-3 border-t border-gray-100 pt-6">
            <div className="h-3 w-14 animate-pulse rounded bg-gray-200" />
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="h-3.5 w-3.5 shrink-0 animate-pulse rounded-full bg-gray-200" />
                <div
                  className="h-3 animate-pulse rounded bg-gray-100"
                  style={{ width: `${70 + i * 5}%` }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  /* ============================================================
     NOT FOUND
     ============================================================ */
  if (!extension) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-white p-8 text-center md:rounded-2xl md:border md:border-gray-100">
        <h3 className="mb-2 text-lg font-bold text-gray-900">
          Extension tidak ditemukan
        </h3>
        <button
          type="button"
          onClick={closePanel}
          className="text-sm text-[#1e88e5] hover:underline"
        >
          Kembali ke daftar
        </button>
      </div>
    );
  }

  const Icon = extension.icon;
  const [iconBg, iconFg] = extension.color.split(" ");

  /* ============================================================
     MAIN RENDER
     ============================================================ */
  return (
    <div className="flex h-full min-h-0 flex-col bg-white md:rounded-2xl md:border md:border-gray-100 md:bg-white md:shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
      {/* ============================================================
          TOP BAR — Close button + drag handle
          ============================================================ */}
      <div className="relative shrink-0">
        {/* Drag handle — mobile only */}
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-gray-300 md:hidden" />

        {/* Close button — semua viewport */}
        <button
          type="button"
          onClick={closePanel}
          aria-label="Tutup panel"
          title="Tutup (Esc)"
          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 md:right-3 md:top-3"
        >
          <X size={16} />
        </button>
      </div>

      {/* ============================================================
          KONTEN SCROLLABLE
          ============================================================ */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {/* ---------- HERO ---------- */}
        <div className="flex shrink-0 items-start gap-4 p-6">
          <div
            className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl ${iconBg} ${iconFg}`}
          >
            <Icon size={28} />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold text-gray-900">
              {extension.name}
            </h1>
            <p className="mt-0.5 text-sm text-gray-500">
              oleh {extension.author}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-500">
              <span className="inline-flex items-center gap-1">
                <Star size={12} className="fill-yellow-400 text-yellow-400" />
                <strong className="text-gray-900">{extension.rating}</strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <Download size={12} />
                {extension.downloads} pemasangan
              </span>
              {extension.size && <span>{extension.size}</span>}
              <span>v{extension.version}</span>
            </div>
          </div>
        </div>

        {/* ---------- ACTION ---------- */}
        <div className="shrink-0 border-t border-gray-100 px-6 py-4">
          <button
            type="button"
            onClick={handleToggle}
            disabled={toggling}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all disabled:cursor-not-allowed ${
              extension.installed
                ? "border border-gray-200 bg-white text-gray-700 hover:border-red-300 hover:text-red-500"
                : "bg-[#0a1128] text-white hover:bg-[#1a2340]"
            } ${toggling ? "opacity-70" : ""}`}
          >
            {toggling ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>
                  {extension.installed ? "Menghapus..." : "Memasang..."}
                </span>
              </>
            ) : extension.installed ? (
              <>
                <Check size={15} />
                <span>Terpasang</span>
              </>
            ) : (
              <>
                <Download size={15} />
                <span>Pasang</span>
              </>
            )}
          </button>
        </div>

        {/* ---------- DESKRIPSI ---------- */}
        <div className="shrink-0 border-t border-gray-100 p-6">
          <h2 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-gray-400">
            Deskripsi
          </h2>
          <p className="text-sm leading-relaxed text-gray-700">
            {extension.longDescription || extension.description}
          </p>
        </div>

        {/* ---------- FITUR ---------- */}
        {extension.features && extension.features.length > 0 && (
          <div className="shrink-0 border-t border-gray-100 p-6">
            <h2 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Fitur
            </h2>
            <ul className="space-y-2">
              {extension.features.map((feature, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 text-sm text-gray-700"
                >
                  <Check
                    size={14}
                    className="mt-0.5 shrink-0 text-emerald-500"
                    strokeWidth={3}
                  />
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Bottom spacer */}
        <div className="h-4 shrink-0" />
      </div>
    </div>
  );
}