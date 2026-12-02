import { Sparkles, AlertCircle, Languages, Eraser, Puzzle, Cloud } from "lucide-react";
import type { FeatureKey } from "@/lib/useEnabledFeatures";

/* ============================================================
   TYPES
   ============================================================ */
export type Extension = {
  id: string;
  name: string;
  author: string;
  description: string;
  longDescription: string;
  category: "produktivitas" | "referensi" | "ai" | "utilitas";
  rating: number;
  reviews: number;
  downloads: string;
  size: string;
  version: string;
  lastUpdate: string;
  installed: boolean;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color: string;
  screenshots?: string[];
  features: string[];
  changelog: { version: string; date: string; note: string }[];
  featureKey?: FeatureKey;

  /* ⚡ Integration (OAuth) flags — BARU */
  integrationType?: "oauth-google";
  integrationStatusUrl?: string;
  integrationConnectUrl?: string;
  integrationDisconnectUrl?: string;
};

/* ============================================================
   DATA
   ============================================================ */
export const initialExtensions: Extension[] = [
  /* ---------- 0. GOOGLE WORKSPACE (integration) ---------- */
  {
    id: "google-workspace",
    name: "Google Workspace",
    author: "Leeyah Official",
    description:
      "Hubungkan Google Drive, Docs & Slides. Buat, edit, dan kelola dokumen langsung dari Leeyah.",
    longDescription:
      "Google Workspace menghubungkan Leeyah dengan akun Google kamu. Setelah terhubung, semua dokumen yang dibuat AI di Leeyah otomatis tersimpan di Google Drive sebagai Docs atau Slides. Kamu juga bisa membuka file tersebut di tab Google untuk edit penuh, share ke orang lain, dan akses dari perangkat manapun.",
    category: "produktivitas",
    rating: 5.0,
    reviews: 0,
    downloads: "—",
    size: "—",
    version: "1.0.0",
    lastUpdate: "Hari ini",
    installed: false,
    icon: Cloud,
    color: "bg-blue-100 text-[#4285F4]",
    integrationType: "oauth-google",
    integrationStatusUrl: "/api/google/status",
    integrationConnectUrl: "/api/google/connect",
    integrationDisconnectUrl: "/api/google/disconnect",
    features: [
      "Google Drive integration",
      "Google Docs & Slides auto-save",
      "Buka file langsung di Google",
      "Share & collaboration siap pakai",
      "Akses dari perangkat manapun",
      "Scope: drive.file, documents, presentations",
    ],
    changelog: [
      {
        version: "1.0.0",
        date: "Hari ini",
        note: "Rilis awal — integrasi Google Docs & Slides",
      },
    ],
  },

  /* ---------- 1. RESEARCH PANEL ---------- */
  {
    id: "research-panel",
    name: "Research Panel",
    author: "JurnalIn Official",
    description:
      "Cari jurnal & artikel akademik langsung dari dalam catatanmu. Highlight teks untuk dapat rekomendasi.",
    longDescription:
      "Research Panel terintegrasi dengan Crossref, Semantic Scholar, dan sumber akademik lain untuk membantu kamu menemukan referensi relevan tanpa keluar dari editor. Cukup highlight paragraf, dan panel akan menampilkan jurnal/artikel terkait yang bisa langsung kamu simpan.",
    category: "referensi",
    rating: 4.9,
    reviews: 1840,
    downloads: "15.2k",
    size: "1.2 MB",
    version: "1.5.0",
    lastUpdate: "2 hari lalu",
    installed: false,
    icon: Sparkles,
    color: "bg-blue-100 text-[#1e88e5]",
    featureKey: "research",
    features: [
      "Pencarian jurnal real-time",
      "Rekomendasi berdasarkan highlight",
      "Simpan ke bookmark lokal",
      "Integrasi Crossref & Semantic Scholar",
      "Preview abstrak tanpa keluar editor",
    ],
    changelog: [
      {
        version: "1.5.0",
        date: "14 Des 2026",
        note: "Tambah sumber Semantic Scholar",
      },
      {
        version: "1.4.0",
        date: "28 Nov 2026",
        note: "Perbaiki relevansi ranking",
      },
    ],
  },

  /* ---------- 2. TYPO CHECKER ---------- */
  {
    id: "typo-checker",
    name: "Typo Checker",
    author: "JurnalIn Official",
    description:
      "Deteksi salah ketik Bahasa Indonesia secara real-time saat kamu menulis.",
    longDescription:
      "Typo Checker memindai setiap kata yang kamu tulis dan menandai kemungkinan salah ketik dengan garis bawah oranye. Klik untuk melihat saran perbaikan. Mendukung kamus Bahasa Indonesia formal dan informal.",
    category: "utilitas",
    rating: 4.6,
    reviews: 920,
    downloads: "8.5k",
    size: "640 KB",
    version: "1.1.0",
    lastUpdate: "5 hari lalu",
    installed: false,
    icon: AlertCircle,
    color: "bg-amber-100 text-[#f59e0b]",
    featureKey: "typo",
    features: [
      "Real-time typo detection",
      "Kamus Bahasa Indonesia",
      "Saran perbaikan satu klik",
      "Abaikan kata teknis/asing",
      "Custom dictionary",
    ],
    changelog: [
      { version: "1.1.0", date: "10 Des 2026", note: "Custom dictionary" },
      { version: "1.0.0", date: "20 Nov 2026", note: "Rilis awal" },
    ],
  },

  /* ---------- 3. GRAMMAR CHECKER ---------- */
  {
    id: "grammar-checker",
    name: "Grammar Checker",
    author: "JurnalIn Labs",
    description:
      "Periksa tata bahasa dan ejaan dengan LanguageTool. Cocok untuk tulisan formal.",
    longDescription:
      "Grammar Checker menggunakan LanguageTool untuk mendeteksi kesalahan tata bahasa, ejaan, dan gaya penulisan. Mendukung Bahasa Indonesia dan Inggris, dengan penjelasan tiap koreksi.",
    category: "ai",
    rating: 4.7,
    reviews: 1120,
    downloads: "9.2k",
    size: "1.8 MB",
    version: "1.2.0",
    lastUpdate: "4 hari lalu",
    installed: false,
    icon: Languages,
    color: "bg-emerald-100 text-[#10b981]",
    featureKey: "grammar",
    features: [
      "Powered by LanguageTool",
      "Dukungan Bahasa Indonesia & Inggris",
      "Penjelasan tiap koreksi",
      "Saran perbaikan inline",
      "Mode formal & santai",
    ],
    changelog: [
      { version: "1.2.0", date: "12 Des 2026", note: "Mode formal/santai" },
      { version: "1.0.0", date: "1 Nov 2026", note: "Rilis awal" },
    ],
  },

  /* ---------- 4. HAPUS BG GAMBAR ---------- */
  {
    id: "remove-bg-image",
    name: "Hapus BG Gambar",
    author: "JurnalIn Labs",
    description:
      "Hapus background gambar otomatis dengan AI. Cocok untuk membuat ilustrasi bersih di catatanmu.",
    longDescription:
      "Hapus BG Gambar menggunakan AI untuk mendeteksi objek utama dalam gambar dan menghapus background-nya secara otomatis. Hasilnya adalah PNG transparan yang siap ditempel ke catatan tanpa background yang mengganggu. Mendukung gambar JPG, PNG, dan WebP dengan ukuran maksimal 5 MB.",
    category: "ai",
    rating: 4.7,
    reviews: 680,
    downloads: "6.4k",
    size: "2.3 MB",
    version: "1.0.0",
    lastUpdate: "1 hari lalu",
    installed: false,
    icon: Eraser,
    color: "bg-violet-100 text-violet-600",
    featureKey: "remove-bg",
    features: [
      "Hapus background otomatis dengan AI",
      "Support JPG, PNG, WebP",
      "Output PNG transparan",
      "Edge detection halus",
      "Preview sebelum & sesudah",
    ],
    changelog: [{ version: "1.0.0", date: "21 Des 2026", note: "Rilis awal" }],
  },
];

/* ============================================================
   STORAGE HELPERS
   ============================================================
   Key: "notebook_enabled_features"
   Format: { [extensionId]: boolean, [featureKey]: boolean }
   ============================================================ */
export const STORAGE_KEY = "notebook_enabled_features";
export const FEATURES_EVENT = "notebook-features-changed";

/** Baca semua status terpasang sebagai map */
export function readInstalledMap(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);

    /* Migrasi format lama (array) → map */
    if (Array.isArray(parsed)) {
      const map: Record<string, boolean> = {};
      parsed.forEach((id: string) => (map[id] = true));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
      return map;
    }
    return parsed;
  } catch {
    return {};
  }
}

/** Tulis seluruh map */
export function writeInstalledMap(map: Record<string, boolean>) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    window.dispatchEvent(new CustomEvent(FEATURES_EVENT));
  } catch {}
}

/**
 * Set satu extension installed/uninstalled.
 * Kalau extension punya featureKey, sync juga ke key featureKey
 * (biar toolbar bisa baca langsung).
 */
export function setExtensionInstalled(id: string, installed: boolean) {
  const map = readInstalledMap();
  const ext = getExtensionById(id);

  map[id] = installed;

  if (ext?.featureKey) {
    map[ext.featureKey] = installed;
  }

  writeInstalledMap(map);

  /* Dispatch event tambahan untuk update panel toolbar */
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("extensions-updated"));
  }
}

/** Cek apakah satu extension terpasang */
export function isExtensionInstalled(id: string): boolean {
  return readInstalledMap()[id] === true;
}

/* ============================================================
   BACKWARD COMPAT
   ============================================================ */
export function getInstalledIds(): string[] {
  const map = readInstalledMap();
  return Object.entries(map)
    .filter(([, v]) => v === true)
    .map(([k]) => k);
}

/** @deprecated pakai setExtensionInstalled */
export function setInstalledIds(ids: string[]) {
  const map: Record<string, boolean> = {};
  ids.forEach((id) => (map[id] = true));
  writeInstalledMap(map);
}

/* ============================================================
   LOOKUP
   ============================================================ */
export function getExtensionById(id: string): Extension | undefined {
  return initialExtensions.find((e) => e.id === id);
}

export function getAllExtensionIds(): string[] {
  return initialExtensions.map((e) => e.id);
}

export function getRelatedExtensions(
  currentId: string,
  category: string,
  limit = 3
): Extension[] {
  return initialExtensions
    .filter((e) => e.id !== currentId && e.category === category)
    .slice(0, limit);
}

/* ============================================================
   EXPORT TAMBAHAN — untuk halaman list & detail
   ============================================================ */

/** Map by id — untuk detail page */
export const EXTENSIONS_DATA: Record<string, Extension> = Object.fromEntries(
  initialExtensions.map((e) => [e.id, e])
);

/** Array — untuk list page */
export const EXTENSIONS_LIST: Extension[] = initialExtensions;

/** Fallback kalau ID tidak ada */
export const FALLBACK_EXTENSION: Extension = {
  id: "unknown",
  name: "Extension Not Found",
  author: "—",
  description: "Detail extension tidak tersedia.",
  longDescription:
    "Extension dengan ID ini tidak ditemukan. Silakan kembali ke daftar dan pilih yang tersedia.",
  category: "utilitas",
  rating: 0,
  reviews: 0,
  downloads: "0",
  size: "—",
  version: "0.0.0",
  lastUpdate: "—",
  installed: false,
  icon: Puzzle,
  color: "bg-white/5 text-gray-400",
  features: [],
  changelog: [],
};

/** Label kategori (English) — untuk ditampilkan di UI */
export const CATEGORY_LABEL: Record<Extension["category"], string> = {
  produktivitas: "Productivity",
  referensi: "Research",
  ai: "AI",
  utilitas: "Utility",
};

/** Semua kategori untuk tab filter */
export const CATEGORIES: { id: Extension["category"] | "all"; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "produktivitas", label: "Produktivitas" },
  { id: "referensi", label: "Referensi" },
  { id: "ai", label: "AI" },
  { id: "utilitas", label: "Utilitas" },
];