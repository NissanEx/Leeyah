"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FolderOpen,
  Play,
  XCircle,
  Loader2,
  Terminal,
  Code2,
  BookOpen,
  CheckCircle2,
} from "lucide-react";
import { importProjectToNotebook } from "@/lib/notebook";

/* ============================================================
   FRAMEWORK LIST
   ============================================================ */
const FRAMEWORKS = [
  { id: "nextjs", label: "Next.js", desc: "React + SSR", tag: "Popular" },
  { id: "vite-react", label: "Vite + React", desc: "Fast SPA", tag: "" },
  { id: "vite-vue", label: "Vite + Vue", desc: "Vue 3 + TS", tag: "" },
  { id: "vite-svelte", label: "Svelte", desc: "Vite + SvelteKit", tag: "" },
  { id: "astro", label: "Astro", desc: "Content-first", tag: "" },
  { id: "nuxt", label: "Nuxt", desc: "Vue meta-framework", tag: "" },
  { id: "remix", label: "Remix", desc: "React fullstack", tag: "" },
  { id: "expo", label: "Expo", desc: "React Native", tag: "Mobile" },
];

/* ============================================================
   TYPES
   ============================================================ */
type LogLine = {
  type: string;
  text: string;
  projectPath?: string;
};

type ImportStatus = "idle" | "scanning" | "importing" | "done" | "error";

/* ============================================================
   COMPONENT
   ============================================================ */
export default function ProjectBuilder() {
  const router = useRouter();

  const [framework, setFramework] = useState("nextjs");
  const [projectName, setProjectName] = useState("my-app");
  const [targetDir, setTargetDir] = useState("");
  const [generating, setGenerating] = useState(false);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [result, setResult] = useState<{
    path: string;
    success: boolean;
  } | null>(null);
  const [error, setError] = useState("");

  /* Import state */
  const [autoImport, setAutoImport] = useState(true);
  const [importStatus, setImportStatus] = useState<ImportStatus>("idle");
  const [importSummary, setImportSummary] = useState<{
    success: number;
    failed: number;
    folderName: string;
  } | null>(null);

  const logRef = useRef<HTMLDivElement>(null);

  /* Auto-scroll log */
  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [logs]);

  /* Cek apakah jalan di Electron */
  const isElectron =
    typeof window !== "undefined" && !!window.electronAPI?.isElectron;

  /* ============================================================
     IMPORT KE NOTEBOOK
     ============================================================ */
  const handleImportToNotebook = async (projectPath: string) => {
    if (!isElectron || !window.electronAPI) return;

    try {
      setImportStatus("scanning");
      setImportSummary(null);

      console.log("[Import] Scanning:", projectPath);

      /* 1. Scan folder */
      const scan = await window.electronAPI.scanProject(projectPath);
      if (!scan.success || !scan.tree) {
        throw new Error(scan.error || "Scan gagal");
      }

      const { tree } = scan;
      console.log("[Import] Found:", tree.files.length, "files");

      setLogs((prev) => [
        ...prev,
        {
          type: "info",
          text: `\n📥 Importing ${tree.files.length} files ke Notebook...\n`,
        },
      ]);

      /* 2. Insert ke Supabase */
      setImportStatus("importing");
      const res = await importProjectToNotebook({
        folderName: tree.rootName,
        files: tree.files,
      });

      setImportSummary({
        success: res.success,
        failed: res.failed,
        folderName: tree.rootName,
      });
      setImportStatus("done");

      setLogs((prev) => [
        ...prev,
        {
          type: "success",
          text: `✅ Imported ${res.success} files ke folder "${tree.rootName}"\n`,
        },
        ...(tree.truncated
          ? [
              {
                type: "warn",
                text: `⚠️ Hanya ${res.success} file pertama yang diimport (limit 300)\n`,
              },
            ]
          : []),
      ]);

      /* 3. Tambahkan folder ke customFolders (localStorage) */
      try {
        const FOLDERS_KEY = "notebook_custom_folders";
        const raw = localStorage.getItem(FOLDERS_KEY);
        const list: string[] = raw ? JSON.parse(raw) : [];
        if (!list.includes(tree.rootName)) {
          list.push(tree.rootName);
          localStorage.setItem(FOLDERS_KEY, JSON.stringify(list));
        }
      } catch {}
    } catch (err: any) {
      console.error("[Import] error:", err);
      setImportStatus("error");
      setLogs((prev) => [
        ...prev,
        {
          type: "error",
          text: `❌ Import gagal: ${err.message}\n`,
        },
      ]);
    }
  };

  /* ============================================================
     LISTEN LOG dari Electron
     ============================================================ */
  useEffect(() => {
    const api = window.electronAPI;
    if (!api) return;

    const cleanup = api.onGenerateLog((data) => {
      setLogs((prev) => [...prev, data]);

      if (data.type === "success" && data.projectPath) {
        setResult({ path: data.projectPath, success: true });

        /* Auto import kalau diaktifkan */
        if (autoImport) {
          void handleImportToNotebook(data.projectPath);
        }
      }

      if (data.type === "error") {
        setResult((prev) => (prev ? { ...prev, success: false } : null));
      }
    });

    return () => {
      if (typeof cleanup === "function") cleanup();
      else api.offGenerateLog();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoImport]);

  /* ============================================================
     ACTIONS
     ============================================================ */
  const handleSelectFolder = async () => {
    if (!isElectron || !window.electronAPI) {
      alert("Fitur ini hanya tersedia di desktop app");
      return;
    }
    const folder = await window.electronAPI.selectFolder();
    if (folder) setTargetDir(folder);
  };

  const handleGenerate = async () => {
    if (!isElectron || !window.electronAPI) {
      alert("Fitur ini hanya tersedia di desktop app");
      return;
    }
    if (!targetDir) {
      setError("Pilih folder target dulu");
      return;
    }
    if (!projectName.trim()) {
      setError("Nama project wajib diisi");
      return;
    }

    setError("");
    setGenerating(true);
    setLogs([]);
    setResult(null);
    setImportStatus("idle");
    setImportSummary(null);

    try {
      await window.electronAPI.generateProject({
        framework,
        projectName: projectName.trim(),
        targetDir,
      });
    } catch (err: any) {
      setError(err?.message || "Gagal generate project");
    } finally {
      setGenerating(false);
    }
  };

  const handleOpenVSCode = async () => {
    if (!result?.path || !isElectron || !window.electronAPI) return;
    const res = await window.electronAPI.openInVSCode(result.path);
    if (!res.success) {
      alert("Gagal buka VSCode. Pastikan command `code` tersedia di PATH.");
    }
  };

  const handleOpenTerminal = async () => {
    if (!result?.path || !isElectron || !window.electronAPI) return;
    const res = await window.electronAPI.openInTerminal(result.path);
    if (!res.success) {
      alert("Gagal buka terminal");
    }
  };

  const handleOpenNotebook = () => {
    router.push("/notebook");
  };

  /* ============================================================
     RENDER
     ============================================================ */
  return (
    <div className="mx-auto max-w-4xl p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Project Builder</h1>
        <p className="mt-1 text-sm text-gray-500">
          Pilih framework, tentukan lokasi, dan sistem akan generate project
          lengkap dengan dependency terinstall.
        </p>
      </div>

      {/* Warning kalau bukan Electron */}
      {!isElectron && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          ⚠️ Fitur ini membutuhkan desktop app. Buka lewat Electron untuk
          mengaktifkan scaffolding.
        </div>
      )}

      {/* Pilih Framework */}
      <div className="mb-6">
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500">
          Pilih Framework
        </label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {FRAMEWORKS.map((fw) => {
            const active = framework === fw.id;
            return (
              <button
                key={fw.id}
                type="button"
                onClick={() => setFramework(fw.id)}
                disabled={generating}
                className={`group relative flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-all disabled:opacity-60 ${
                  active
                    ? "border-black bg-gray-50 shadow-sm"
                    : "border-gray-200 bg-white hover:border-gray-400"
                }`}
              >
                {fw.tag && (
                  <span className="absolute right-2 top-2 rounded bg-black px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white">
                    {fw.tag}
                  </span>
                )}
                <span className="text-[13px] font-bold text-gray-900">
                  {fw.label}
                </span>
                <span className="text-[10px] text-gray-500">{fw.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Nama Project */}
      <div className="mb-4">
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500">
          Nama Project
        </label>
        <input
          type="text"
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          placeholder="my-app"
          disabled={generating}
          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:border-black focus:outline-none disabled:bg-gray-50"
        />
        <p className="mt-1 text-[10px] text-gray-400">
          Huruf kecil, angka, -, dan _ saja
        </p>
      </div>

      {/* Folder Target */}
      <div className="mb-4">
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500">
          Folder Target
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={targetDir}
            readOnly
            placeholder="Belum dipilih..."
            className="flex-1 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleSelectFolder}
            disabled={generating || !isElectron}
            className="flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <FolderOpen size={13} />
            Pilih
          </button>
        </div>
      </div>

      {/* Auto-import Toggle */}
      <div className="mb-4 flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 p-3">
        <input
          type="checkbox"
          id="auto-import"
          checked={autoImport}
          onChange={(e) => setAutoImport(e.target.checked)}
          disabled={generating}
          className="h-4 w-4 rounded border-gray-300"
        />
        <label
          htmlFor="auto-import"
          className="flex flex-1 cursor-pointer items-center gap-2 text-xs text-gray-700"
        >
          <BookOpen size={13} />
          Otomatis import ke Notebook setelah generate selesai
        </label>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Generate Button */}
      <button
        type="button"
        onClick={handleGenerate}
        disabled={
          generating || !targetDir || !projectName.trim() || !isElectron
        }
        className="mb-6 flex w-full items-center justify-center gap-2 rounded-lg bg-black px-4 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {generating ? (
          <>
            <Loader2 size={15} className="animate-spin" />
            Generating...
          </>
        ) : (
          <>
            <Play size={15} fill="currentColor" />
            Generate Project
          </>
        )}
      </button>

      {/* Import Status */}
      {(importStatus === "scanning" || importStatus === "importing") && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-700">
          <Loader2 size={13} className="animate-spin" />
          {importStatus === "scanning"
            ? "Scanning project files..."
            : "Importing to Notebook..."}
        </div>
      )}

      {importStatus === "done" && importSummary && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5">
          <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
          <div className="flex-1">
            <p className="text-xs font-semibold text-emerald-800">
              {importSummary.success} file diimport ke folder &ldquo;
              {importSummary.folderName}&rdquo;
            </p>
            {importSummary.failed > 0 && (
              <p className="mt-0.5 text-[10px] text-emerald-700">
                {importSummary.failed} file gagal
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleOpenNotebook}
            className="shrink-0 rounded-md bg-emerald-600 px-3 py-1.5 text-[10px] font-medium text-white transition hover:bg-emerald-700"
          >
            Buka Notebook
          </button>
        </div>
      )}

      {/* Logs */}
      {logs.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-gray-800 bg-[#0d1117]">
          <div className="flex items-center justify-between border-b border-gray-800 bg-[#161b22] px-3 py-2">
            <div className="flex items-center gap-2">
              <Terminal size={12} className="text-gray-400" />
              <span className="text-[10px] font-medium text-gray-400">
                Output
              </span>
            </div>
            {generating && (
              <span className="flex items-center gap-1 text-[10px] text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Running
              </span>
            )}
          </div>
          <div
            ref={logRef}
            className="max-h-[400px] overflow-auto p-3 font-mono text-[11px] leading-relaxed text-gray-300"
          >
            {logs.map((log, i) => (
              <div
                key={i}
                className={`whitespace-pre-wrap break-all ${
                  log.type === "error"
                    ? "text-red-400"
                    : log.type === "success"
                    ? "font-bold text-emerald-400"
                    : log.type === "warn"
                    ? "text-amber-400"
                    : log.type === "info"
                    ? "text-blue-400"
                    : ""
                }`}
              >
                {log.text}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Result Actions */}
      {result?.success && (
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={handleOpenVSCode}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
          >
            <Code2 size={13} />
            Buka di VSCode
          </button>
          <button
            type="button"
            onClick={handleOpenTerminal}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
          >
            <Terminal size={13} />
            Buka Terminal
          </button>
        </div>
      )}

      {/* Result Error */}
      {result && !result.success && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          <XCircle size={13} />
          Generate gagal. Cek log di atas.
        </div>
      )}
    </div>
  );
}