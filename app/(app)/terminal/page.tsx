"use client";

import NotebookTree from "./_components/NotebookTree";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Folder,
  FileText,
  Plus,
  Terminal as TerminalIcon,
  Trash2,
  Play,
  Loader2,
  ExternalLink,
  Lock,
} from "lucide-react";

/* ============================================================
   TYPES
   ============================================================ */
type Tab = "recently" | "command" | "check";

type TerminalLine = {
  id: string;
  type: "input" | "output" | "error" | "info";
  text: string;
};

const KNOWLEDGE_GROUPS = [
  { id: "k1", title: "social sciences", meta: "→ 8 disciplines" },
  { id: "k2", title: "natural sciences", meta: "→ 6 disciplines" },
  { id: "k3", title: "formal sciences", meta: "→ 5 disciplines" },
  { id: "k4", title: "humanities", meta: "→ 6 disciplines" },
  { id: "k5", title: "professions", meta: "→ 7 disciplines" },
];

/* ============================================================
   PAGE
   ============================================================ */
export default function TerminalPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>("recently");
  const [isElectron, setIsElectron] = useState(false);
  const [cwd, setCwd] = useState("~");
  const [isRunning, setIsRunning] = useState(false);
  const [commandInput, setCommandInput] = useState("");

  const [lines, setLines] = useState<TerminalLine[]>([]);

  const terminalBodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  /* ============================================================
     DETEKSI ELECTRON + SET PESAN AWAL
     ============================================================ */
  useEffect(() => {
    if (typeof window === "undefined") return;

    const api = (window as any).electronAPI;
    const electron = !!api?.isElectron;
    setIsElectron(electron);

    if (electron) {
      setLines([
        {
          id: "welcome",
          type: "info",
          text: "Leeyah Terminal v1.0 — Live shell",
        },
        {
          id: "hint",
          type: "info",
          text: "▸ Ketik command (ls, dir, whoami, git status, pwd, cd)",
        },
      ]);

      if (api.getTerminalCwd) {
        api
          .getTerminalCwd()
          .then((p: string) => setCwd(p))
          .catch(() => {});
      }

      if (api.onTerminalOutput) {
        const cleanup = api.onTerminalOutput(
          (data: { text: string; error?: boolean }) => {
            if (data.text === "__CLEAR__") {
              setLines([]);
              return;
            }

const parts = data.text.split("\n");
// buang hanya trailing empty (dari newline di akhir chunk)
if (parts.length > 0 && parts[parts.length - 1] === "") {
  parts.pop();
}
            setLines((prev) => [
              ...prev,
              ...parts.map((text: string, i: number) => ({
                id: `out-${Date.now()}-${i}`,
                type: data.error
                  ? ("error" as const)
                  : ("output" as const),
                text,
              })),
            ]);

            setIsRunning(false);
          }
        );

        return () => {
          if (typeof cleanup === "function") cleanup();
        };
      }
    } else {
      setLines([
        {
          id: "welcome",
          type: "info",
          text: "Leeyah Terminal v1.0 — Web Preview",
        },
        {
          id: "warn",
          type: "error",
          text: "✗ Terminal tidak dapat menjalankan command di web browser",
        },
        {
          id: "hint",
          type: "info",
          text: "▸ Install Leeyah Desktop App untuk mengakses terminal native PC",
        },
      ]);
    }
  }, []);

  /* Auto scroll terminal */
  useEffect(() => {
    if (terminalBodyRef.current) {
      terminalBodyRef.current.scrollTop =
        terminalBodyRef.current.scrollHeight;
    }
  }, [lines]);

  /* Auto focus input */
  useEffect(() => {
    if (isElectron) {
      inputRef.current?.focus();
    }
  }, [isElectron]);

  /* ============================================================
     HANDLE COMMAND
     ============================================================ */
  const handleCommand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commandInput.trim() || isRunning) return;

    if (!isElectron) {
      setLines((l) => [
        ...l,
        {
          id: `web-${Date.now()}`,
          type: "input",
          text: commandInput.trim(),
        },
        {
          id: `web-warn-${Date.now()}`,
          type: "error",
          text: "✗ Terminal hanya berfungsi di Leeyah Desktop App",
        },
      ]);
      setCommandInput("");
      return;
    }

    const cmd = commandInput.trim();

    setLines((l) => [
      ...l,
      { id: `in-${Date.now()}`, type: "input", text: cmd },
    ]);

    setCommandInput("");
    setIsRunning(true);

    const api = (window as any).electronAPI;
    if (api?.sendCommand) {
      try {
        api.sendCommand(cmd);

        if (cmd.startsWith("cd ")) {
          setTimeout(() => {
            api.getTerminalCwd?.().then((p: string) => setCwd(p));
          }, 300);
        }

        setTimeout(() => setIsRunning(false), 10000);
      } catch {
        setLines((l) => [
          ...l,
          {
            id: `err-${Date.now()}`,
            type: "error",
            text: "Gagal mengirim command ke shell",
          },
        ]);
        setIsRunning(false);
      }
    }
  };

  const clearTerminal = () => {
    setLines([
      {
        id: `clear-${Date.now()}`,
        type: "info",
        text: isElectron ? "▸ Terminal cleared." : "▸ Preview cleared.",
      },
    ]);
    const api = (window as any).electronAPI;
    api?.clearTerminal?.();
  };

  /* ============================================================
     HANDLE FOLDER CLICK — pindah CWD terminal otomatis
     ============================================================ */
  const handleFolderClick = async (folderPath: string) => {
    if (!isElectron) return;

    const api = (window as any).electronAPI;
    if (!api?.setTerminalCwd) return;

    try {
      const result = await api.setTerminalCwd(folderPath);

      if (result?.success && result.cwd) {
        setCwd(result.cwd);

        setLines((l) => [
          ...l,
          {
            id: `cd-${Date.now()}`,
            type: "info",
            text: `▸ cd → ${result.cwd}`,
          },
        ]);
      } else {
        setLines((l) => [
          ...l,
          {
            id: `cd-err-${Date.now()}`,
            type: "error",
            text: `✗ Gagal pindah folder: ${result?.error || "Unknown"}`,
          },
        ]);
      }
    } catch (err) {
      console.error("[Terminal] set cwd error:", err);
    }
  };

  return (
    /* FIX: h-screen + overflow-hidden → halaman tidak bisa scroll */
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#0a0a0a] text-white">
      {/* ============================================================
          TOP NAV — Tabs
          ============================================================ */}
      <header className="flex shrink-0 items-center gap-4 border-b border-white/5 bg-[#0a0a0a] px-4 py-3">
        {(
          [
            { id: "recently", label: "recently", icon: Folder },
            { id: "command", label: "from command", icon: TerminalIcon },
            { id: "check", label: "check again", icon: ExternalLink },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-1.5 text-[11px] font-medium transition-colors ${
                active ? "text-white" : "text-gray-500 hover:text-gray-300"
              }`}
            >
              <Icon size={11} strokeWidth={active ? 2.4 : 1.8} />
              {t.label}
            </button>
          );
        })}
      </header>

      {/* ============================================================
          MAIN — 2 COLUMN
          FIX: min-h-0 + overflow-hidden → grid tidak mendorong scroll
          FIX: grid-rows-2 lg:grid-rows-1 → mobile stacking tetap dibatasi
          ============================================================ */}
      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-2 overflow-hidden lg:grid-cols-[1.55fr_1fr] lg:grid-rows-1">
        {/* ============================================================
            LEFT — TERMINAL + KNOWLEDGE LAB
            ============================================================ */}
        <div className="flex min-h-0 flex-col overflow-hidden border-r border-white/5">
          {/* Terminal header */}
          <div className="flex shrink-0 items-center justify-between border-b border-white/5 px-4 py-2.5">
            <div className="flex items-center gap-2.5">
              <TerminalIcon
                size={12}
                className={isElectron ? "text-emerald-400" : "text-gray-500"}
              />
              <span className="text-[12px] font-semibold tracking-tight text-white">
                terminal
              </span>

              <span className="flex items-center gap-1.5 rounded border border-white/5 bg-white/[0.03] px-1.5 py-0.5 font-mono text-[9px] text-gray-500">
                <Folder size={8} />
                {cwd}
              </span>

              {isElectron ? (
                <span className="rounded-sm border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-emerald-400">
                  Live
                </span>
              ) : (
                <span className="flex items-center gap-1 rounded-sm border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-amber-400">
                  <Lock size={8} />
                  Web Only
                </span>
              )}

              {isRunning && (
                <span className="flex items-center gap-1 text-[10px] text-emerald-400">
                  <Loader2 size={10} className="animate-spin" />
                  running
                </span>
              )}
            </div>

            <button
              onClick={clearTerminal}
              className="flex h-6 w-6 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-white/10 hover:text-white"
              title="Clear terminal"
            >
              <Trash2 size={11} />
            </button>
          </div>

          {/* Terminal output — SCROLL AREA UTAMA */}
          <div
            ref={terminalBodyRef}
            onClick={() => {
              if (isElectron) inputRef.current?.focus();
            }}
            className={`min-h-0 flex-1 overflow-y-auto px-4 py-3 font-mono text-[12px] leading-relaxed [scrollbar-width:thin] ${
              isElectron ? "cursor-text" : "cursor-not-allowed"
            }`}
          >
            {lines.map((line) => (
              <div key={line.id} className="whitespace-pre-wrap break-all">
                {line.type === "input" && (
                  <>
                    <span className="mr-1.5 font-bold text-emerald-400">
                      $
                    </span>
                    <span className="text-gray-100">{line.text}</span>
                  </>
                )}
                {line.type === "output" && (
                  <span className="text-gray-300">
                    {line.text || "\u00A0"}
                  </span>
                )}
                {line.type === "info" && (
                  <span className="text-blue-400">{line.text}</span>
                )}
                {line.type === "error" && (
                  <span className="text-red-400">{line.text}</span>
                )}
              </div>
            ))}

            {isRunning && (
              <div className="flex items-center gap-2 py-1 text-gray-500">
                <Loader2 size={11} className="animate-spin" />
                <span className="text-[11px] italic">Executing...</span>
              </div>
            )}
          </div>

          {/* Terminal input form */}
          <form
            onSubmit={handleCommand}
            className={`flex shrink-0 items-center gap-2 border-t border-white/5 px-4 py-3 transition-opacity ${
              !isElectron ? "opacity-60" : ""
            }`}
          >
            <span
              className={`font-mono text-[13px] font-bold ${
                isElectron ? "text-emerald-400" : "text-gray-600"
              }`}
            >
              $
            </span>

            <input
              ref={inputRef}
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              placeholder={
                isElectron
                  ? "Ketik command... (ls, dir, whoami, git status)"
                  : "Terminal hanya jalan di desktop app"
              }
              autoComplete="off"
              spellCheck={false}
              disabled={isRunning || !isElectron}
              className="flex-1 bg-transparent font-mono text-[12px] text-white placeholder-gray-500 outline-none disabled:cursor-not-allowed disabled:opacity-50"
            />

            <button
              type="submit"
              disabled={!commandInput.trim() || isRunning || !isElectron}
              className={`flex h-7 w-7 items-center justify-center rounded-md transition-all disabled:cursor-not-allowed disabled:opacity-30 ${
                isElectron
                  ? "bg-white text-black hover:bg-gray-200"
                  : "bg-white/10 text-gray-500"
              }`}
              title={
                isElectron
                  ? "Run command"
                  : "Terminal hanya tersedia di desktop app"
              }
            >
              {isRunning ? (
                <Loader2 size={11} className="animate-spin" />
              ) : (
                <Play size={11} fill="currentColor" />
              )}
            </button>
          </form>

          {/* ============================================================
              KNOWLEDGE LAB — dikunci shrink-0, tidak ikut scroll
              ============================================================ */}
          <div className="shrink-0 border-t border-white/5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-white/5 px-4 py-2.5">
              <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-gray-500">
                <Folder size={9} />
                areas
              </span>
              <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-gray-500">
                <Folder size={9} />
                disciplines
              </span>
              <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-gray-500">
                <Folder size={9} />
                research fields
              </span>
            </div>

            <div className="flex items-center gap-2 border-b border-white/5 px-4 py-2.5">
              <span className="text-[10px] font-bold text-gray-500">A</span>
              <span className="text-[12px] font-semibold tracking-tight text-white">
                knowledge lab
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 p-3">
              {KNOWLEDGE_GROUPS.map((group) => (
                <button
                  key={group.id}
                  className="group flex flex-col items-start gap-1 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2.5 text-left transition-all hover:border-white/15 hover:bg-white/[0.04]"
                >
                  <p className="text-[11.5px] font-medium text-gray-200 transition-colors group-hover:text-white">
                    {group.title}
                  </p>
                  <p className="text-[10px] text-gray-500">{group.meta}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ============================================================
            RIGHT — NOTEBOOK TREE
            Scroll internal ada di dalam <NotebookTree />
            ============================================================ */}
        <div className="flex min-h-0 flex-col overflow-hidden border-l border-white/5">
          <NotebookTree onFolderClick={handleFolderClick} />
        </div>
      </div>
    </div>
  );
}