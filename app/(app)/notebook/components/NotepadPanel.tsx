"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Editor from "react-simple-code-editor";
import Prism from "prismjs";
import fastDiff from "fast-diff";
import { getNotes } from "@/lib/notebook";
import {
  buildPreviewHtml,
  buildConnectedPreview,
  fileName,
  type SiblingFile,
} from "@/lib/notebook/preview";
import "prismjs/components/prism-markup";
import "prismjs/components/prism-css";
import "prismjs/components/prism-clike";
import "prismjs/components/prism-javascript";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-python";
import "prismjs/components/prism-json";
import "prismjs/components/prism-sql";
import "prismjs/components/prism-bash";

import {
  Code,
  Copy,
  Trash2,
  Archive,
  X,
  ChevronRight,
  Save,
  Folder,
  Loader2,
  Play,
  Users,
  Maximize2,
  Minimize2,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/lib/hooks/useUser";
import { getNote } from "@/lib/notebook";

/* ============================================================
   CONSTANTS
   ============================================================ */
const PYODIDE_INDEX_URL =
  "https://cdn.jsdelivr.net/pyodide/v0.27.2/full/";
const AUTOSAVE_DELAY = 1200;
const BROADCAST_DELAY = 200;
const CURSOR_DELAY = 150;
const POLL_INTERVAL = 2000;

const NOTEPAD_LANGUAGES = [
  { id: "plaintext", label: "Plain", prism: null },
  { id: "javascript", label: "JavaScript", prism: "javascript" },
  { id: "typescript", label: "TypeScript", prism: "typescript" },
  { id: "python", label: "Python", prism: "python" },
  { id: "html", label: "HTML", prism: "markup" },
  { id: "css", label: "CSS", prism: "css" },
  { id: "json", label: "JSON", prism: "json" },
  { id: "sql", label: "SQL", prism: "sql" },
  { id: "bash", label: "Bash", prism: "bash" },
] as const;

export type NotepadLanguage = (typeof NOTEPAD_LANGUAGES)[number]["id"];

const EXT_MAP: Record<NotepadLanguage, string> = {
  plaintext: "txt",
  javascript: "js",
  typescript: "ts",
  python: "py",
  html: "html",
  css: "css",
  json: "json",
  sql: "sql",
  bash: "sh",
};

type OutputLine = {
  type: "log" | "error" | "warn" | "info";
  text: string;
};

type InitialData = {
  filename: string;
  code: string;
  language: string;
};

type Collaborator = {
  userId: string;
  name: string;
  initials: string;
  avatarUrl?: string | null;
};

type RemoteCursor = {
  userId: string;
  name: string;
  initials: string;
  line: number;
  column: number;
  updatedAt: number;
};

/* ============================================================
   HELPERS
   ============================================================ */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function buildInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "??"
  );
}

function highlightWithDiff(
  code: string,
  language: NotepadLanguage,
  originalCode: string
): string {
  const lang = NOTEPAD_LANGUAGES.find((l) => l.id === language);

  if (!lang?.prism) {
    if (!originalCode || originalCode === code) return escapeHtml(code);
    const diffs = fastDiff(originalCode, code);
    let html = "";
    for (const [type, text] of diffs) {
      if (!text) continue;
      if (type === 1) {
        html += `<span class="diff-added">${escapeHtml(text)}</span>`;
      } else if (type === 0) {
        html += escapeHtml(text);
      }
    }
    return html;
  }

  const grammar = Prism.languages[lang.prism];
  if (!grammar) return escapeHtml(code);

  if (!originalCode || originalCode === code) {
    return Prism.highlight(code, grammar, lang.prism);
  }

  const diffs = fastDiff(originalCode, code);
  let html = "";
  for (const [type, text] of diffs) {
    if (!text) continue;
    const hi = Prism.highlight(text, grammar, lang.prism);
    if (type === 1) {
      html += `<span class="diff-added">${hi}</span>`;
    } else if (type === 0) {
      html += hi;
    }
  }
  return html;
}

function stripTypeScript(src: string): string {
  return src
    .replace(/:\s*(string|number|boolean|any|void|never|unknown)\b/g, "")
    .replace(/:\s*\w+(\[\])?/g, "")
    .replace(/interface\s+\w+\s*{[\s\S]*?}/g, "")
    .replace(/type\s+\w+\s*=\s*[^;]+;/g, "")
    .replace(/\bas\s+\w+/g, "")
    .replace(/<[A-Z]\w*(,\s*\w+)*>/g, "");
}
function formatError(err: unknown): string {

  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  if (err && typeof err === "object") {
    const anyErr = err as Record<string, unknown>;
    if (anyErr.message) return String(anyErr.message);
    if (anyErr.details) return String(anyErr.details);
    if (anyErr.hint) return String(anyErr.hint);
    if (anyErr.error) return formatError(anyErr.error);
    try {
      return JSON.stringify(err);
    } catch {
      return "Unknown error";
    }
  }
  return String(err);
}

/* ============================================================
   SESSION PERSISTENCE — survive navigation
   ============================================================ */
const NOTEPAD_STATE_KEY = "notepad_panel_state_v1";
const NOTEPAD_STATE_TTL = 60 * 60 * 1000; // 1 jam

type NotepadState = {
  noteId: string | null;
  folderName: string | null;
  filename: string;
  code: string;
  originalCode: string;
  language: NotepadLanguage;
  dirty: boolean;
  savedAt: number;
};

function readNotepadState(): NotepadState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(NOTEPAD_STATE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as NotepadState;
    if (Date.now() - data.savedAt > NOTEPAD_STATE_TTL) {
      sessionStorage.removeItem(NOTEPAD_STATE_KEY);
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

function writeNotepadState(state: Omit<NotepadState, "savedAt">) {
  if (typeof window === "undefined") return;
  try {
    /* Guard: skip kalau code >2MB (hindari quota overflow) */
    if (state.code.length > 2 * 1024 * 1024) {
      console.warn("[Notepad] code too large, skip persist");
      return;
    }
    sessionStorage.setItem(
      NOTEPAD_STATE_KEY,
      JSON.stringify({ ...state, savedAt: Date.now() })
    );
  } catch (err) {
    console.warn("[Notepad] persist failed:", err);
    try {
      sessionStorage.removeItem(NOTEPAD_STATE_KEY);
    } catch {}
  }
}

function clearNotepadState() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(NOTEPAD_STATE_KEY);
  } catch {}
}

/* ============================================================
   PYODIDE CDN
   ============================================================ */
type PyodideLike = {
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdout: (opts: { batched: (text: string) => void }) => void;
  setStderr: (opts: { batched: (text: string) => void }) => void;
};

declare global {
  interface Window {
    loadPyodide?: (opts: { indexURL: string }) => Promise<PyodideLike>;
  }
}

function loadPyodideFromCDN(): Promise<PyodideLike> {
  return new Promise((resolve, reject) => {
    if (window.loadPyodide) {
      window
        .loadPyodide({ indexURL: PYODIDE_INDEX_URL })
        .then(resolve)
        .catch(reject);
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-pyodide="true"]'
    );

    const onReady = () => {
      if (!window.loadPyodide) {
        reject(new Error("Pyodide script loaded tapi API tidak tersedia"));
        return;
      }
      window
        .loadPyodide({ indexURL: PYODIDE_INDEX_URL })
        .then(resolve)
        .catch(reject);
    };

    if (existing) {
      existing.addEventListener("load", onReady, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = `${PYODIDE_INDEX_URL}pyodide.js`;
    script.async = true;
    script.dataset.pyodide = "true";
    script.onload = onReady;
    script.onerror = () =>
      reject(new Error("Gagal memuat Pyodide dari CDN"));
    document.head.appendChild(script);
  });
}

/* ============================================================
   PROPS
   ============================================================ */
type NotepadPanelProps = {
  folderName: string | null;
  initialData?: InitialData | null;
  onSave: (filename: string, content: string) => Promise<void>;
  onDirtyChange?: (dirty: boolean) => void;
  onClose: () => void;
  hideSave?: boolean;
  embedded?: boolean;
  noteId?: string | null;
};

/* ============================================================
   COMPONENT
   ============================================================ */
export default function NotepadPanel({
  folderName,
  initialData,
  onSave,
  onDirtyChange,
  onClose,
  hideSave = false,
  embedded = false,
  noteId = null,
}: NotepadPanelProps) {
  const supabase = createClient();
  const { user: currentUser } = useUser();

  const currentUserName =
    currentUser?.user_metadata?.full_name ||
    currentUser?.user_metadata?.name ||
    currentUser?.email?.split("@")[0] ||
    "Anonim";

  const currentUserAvatar =
    currentUser?.user_metadata?.avatar_url ||
    currentUser?.user_metadata?.picture ||
    null;

const [siblingFiles, setSiblingFiles] = useState<SiblingFile[]>([]);
  const [code, setCode] = useState(initialData?.code ?? "");
  const [originalCode, setOriginalCode] = useState(initialData?.code ?? "");
  const [language, setLanguage] = useState<NotepadLanguage>(
    (initialData?.language as NotepadLanguage) ?? "plaintext"
  );

  /* Toolbar */
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filename, setFilename] = useState("");
  const [saveOpen, setSaveOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");

  /* Run */
  const [running, setRunning] = useState(false);
  const [outputOpen, setOutputOpen] = useState(false);
  const [output, setOutput] = useState<OutputLine[]>([]);
const [previewHtml, setPreviewHtml] = useState<string | null>(null);
/* ⚡ Hasil navigasi di preview (link di iframe) */
const [navPreviewHtml, setNavPreviewHtml] = useState<string | null>(null);
  const [pyLoading, setPyLoading] = useState(false);
  const [previewMaximized, setPreviewMaximized] = useState(false);
  /* ⚡ Split view live preview modal */
  const [splitViewOpen, setSplitViewOpen] = useState(false);
  const [debouncedCode, setDebouncedCode] = useState(code);
  /* Collaboration */
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [showCollabList, setShowCollabList] = useState(false);
  const [remoteEditing, setRemoteEditing] = useState(false);
  const [remoteCursors, setRemoteCursors] = useState<
    Record<string, RemoteCursor>
  >({});

  /* Refs */
  const panelRef = useRef<HTMLDivElement>(null);
  const workerRef = useRef<Worker | null>(null);
  const pyodideRef = useRef<PyodideLike | null>(null);
  const lastFilenameRef = useRef<string | null>(null);
  const skipNextAutosaveRef = useRef(false);
  const didRestoreRef = useRef(false);  // ⚡ guard sekali restore

  /* Live sync refs */
  const channelRef = useRef<any>(null);
  const connectedRef = useRef(false);
  const applyingRemoteRef = useRef(false);
  const broadcastTimerRef = useRef<NodeJS.Timeout | null>(null);
  const cursorTimerRef = useRef<NodeJS.Timeout | null>(null);
  const remoteIndicatorTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastCursorRef = useRef({ line: 1, column: 1 });

  /* Refs untuk akses nilai terbaru di dalam setInterval */
  const codeRef = useRef(code);
  const dirtyRef = useRef(dirty);

  useEffect(() => {
    codeRef.current = code;
  }, [code]);
  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  /* ⚡ Debounce code untuk live preview (300ms) */
  useEffect(() => {
    const t = setTimeout(() => setDebouncedCode(code), 300);
    return () => clearTimeout(t);
  }, [code]);

const livePreviewHtml = useMemo(() => {
  if (!debouncedCode.trim()) return null;

  return buildConnectedPreview(
    debouncedCode,
    initialData?.filename || "",
    language,
    siblingFiles
  );
}, [debouncedCode, language, siblingFiles, initialData?.filename]);
  /* ⚡ Load semua file di folder yang sama saat mount / folder berubah */
useEffect(() => {
  let cancelled = false;

  async function loadSiblings() {
    // Kalau bukan file HTML atau gak ada folder → skip
    const isHtml =
      language === "html" ||
      (initialData?.filename || "").toLowerCase().endsWith(".html") ||
      (initialData?.filename || "").toLowerCase().endsWith(".htm");

    if (!isHtml) {
      setSiblingFiles([]);
      return;
    }

    try {
      const all = await getNotes(null);
      if (cancelled) return;

      const currentFilename = initialData?.filename || "";
      const folder =
        folderName ??
        (currentFilename.includes("/")
          ? currentFilename.slice(0, currentFilename.lastIndexOf("/"))
          : null);

const siblings: SiblingFile[] = (all || [])
  .filter((n) => {
    const title = n.title || "";
    if (!folder) return false;
    if (!title.startsWith(`${folder}/`)) return false;
    const rest = title.slice(folder.length + 1);
    if (rest.includes("/")) return false;
    if (title === currentFilename) return false;
    return true;
  })
  .map((n) => ({
    title: fileName(n.title || ""),
    content: n.content || "",
  }));

console.log("[Notepad] 🔗 siblings loaded:", siblings.map((s) => s.title));
setSiblingFiles(siblings);
    } catch (err) {
      console.warn("[Notepad] load siblings error:", err);
      if (!cancelled) setSiblingFiles([]);
    }
  }

  loadSiblings();
  return () => {
    cancelled = true;
  };
}, [language, folderName, initialData?.filename]);

/* ⚡ Listen navigasi dari iframe preview — pindah antar HTML di folder */
useEffect(() => {
  const handleMessage = (e: MessageEvent) => {
    if (!e.data || e.data.type !== "notepad-navigate") return;

    const href = String(e.data.href || "").trim();
    if (!href) return;

    /* Resolve href → filename clean */
    const clean = href
      .replace(/^\.\//, "")
      .split("?")[0]
      .split("#")[0]
      .trim();
    const lowerClean = clean.toLowerCase();

    /* Cari HTML target di siblings */
    const target = siblingFiles.find(
      (s) => s.title.toLowerCase() === lowerClean
    );

    if (!target) {
      console.warn("[Notepad] nav target not found:", clean);
      return;
    }

/* Rebuild preview dengan HTML target */
const newPreview = buildPreviewHtml(target.content, siblingFiles);
setPreviewHtml(newPreview);
setNavPreviewHtml(newPreview);   /* ⚡ update split view juga */

console.log("[Notepad] 🔗 navigate →", target.title);
  };

  window.addEventListener("message", handleMessage);
  return () => window.removeEventListener("message", handleMessage);
}, [siblingFiles]);

  const isExistingFile = !!initialData?.filename;

  /* ============================================================
     DIFF STATS
     ============================================================ */
  const diffStats = useMemo(() => {
    if (!originalCode || originalCode === code) {
      return { added: 0, removed: 0, hasChanges: false };
    }
    const diffs = fastDiff(originalCode, code);
    let added = 0;
    let removed = 0;
    for (const [type, text] of diffs) {
      if (type === 1) added += text.length;
      else if (type === -1) removed += text.length;
    }
    return { added, removed, hasChanges: added > 0 || removed > 0 };
  }, [originalCode, code]);

  /* ============================================================
     SYNC initialData
     ============================================================ */
  useEffect(() => {
    const incoming = initialData?.filename ?? null;

    if (!incoming) {
      if (lastFilenameRef.current !== null) {
        lastFilenameRef.current = null;
        skipNextAutosaveRef.current = true;
        setCode("");
        setOriginalCode("");
        setLanguage("plaintext");
        setDirty(false);
        setSaveStatus("idle");
      }
      return;
    }

    if (incoming !== lastFilenameRef.current) {
      lastFilenameRef.current = incoming;
      skipNextAutosaveRef.current = true;
      const initial = initialData?.code ?? "";
      setCode(initial);
      setOriginalCode(initial);
      setLanguage(
        (initialData?.language as NotepadLanguage) ?? "plaintext"
      );
      setDirty(false);
      setSaveStatus("idle");
    }
  }, [initialData?.filename, initialData?.code, initialData?.language]);

  /* Auto-scroll */
  useEffect(() => {
    const t = setTimeout(() => {
      panelRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 80);
    return () => clearTimeout(t);
  }, []);

  /* Notify dirty */
  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  /* ============================================================
     PERSIST ke sessionStorage — debounced 500ms
     Biar tidak spam tiap karakter
     ============================================================ */
  useEffect(() => {
    /* Skip kalau belum ada isi apapun */
    if (!code && !originalCode && !initialData?.filename) return;

    const timer = setTimeout(() => {
      writeNotepadState({
        noteId: noteId ?? null,
        folderName: folderName ?? null,
        filename: initialData?.filename ?? "",
        code,
        originalCode,
        language,
        dirty,
      });
    }, 500);

    return () => clearTimeout(timer);
  }, [
    code,
    originalCode,
    language,
    dirty,
    noteId,
    folderName,
    initialData?.filename,
  ]);

  /* Cleanup worker */
  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
    };
  }, []);
    /* ============================================================
     RESTORE dari sessionStorage — sekali saat mount
     Handles: user ketik kode → ganti menu → balik, kode tetap ada
     ============================================================ */
  useEffect(() => {
    if (didRestoreRef.current) return;
    didRestoreRef.current = true;

    const saved = readNotepadState();
    if (!saved) return;

    /* Cek apakah state cocok dengan konteks saat ini */
    const currentNoteId = noteId ?? null;
    const currentFolder = folderName ?? null;
    const incomingFilename = initialData?.filename ?? "";

    if (saved.noteId !== currentNoteId) return;
    if (saved.folderName !== currentFolder) return;
    if (saved.filename !== incomingFilename) return;

    console.log(
      "[Notepad] 🔄 restore from session:",
      saved.filename || "(blank)",
      saved.code.length,
      "chars"
    );

    setCode(saved.code);
    setOriginalCode(saved.originalCode);
    setLanguage(saved.language);
    if (incomingFilename) {
      lastFilenameRef.current = incomingFilename;
    }
    setDirty(saved.dirty);
    skipNextAutosaveRef.current = true;
  }, [noteId, folderName, initialData?.filename]);

  /* ============================================================
     REALTIME + POLLING
     ============================================================ */
  useEffect(() => {
    if (!noteId || !currentUser?.id) {
      console.log("[LiveSync] ⚠️ skip: no noteId or user", {
        noteId,
        userId: currentUser?.id,
      });
      return;
    }

    console.log("[LiveSync] 🚀 setup channel:", {
      noteId,
      userId: currentUser.id,
      channelName: `note-${noteId}`,
    });

    const channel = supabase.channel(`note-${noteId}`, {
      config: {
        broadcast: { self: false, ack: true },
        presence: { key: currentUser.id },
      },
    });

    channelRef.current = channel;

    /* Presence */
    channel.on("presence", { event: "sync" }, () => {
      const state = channel.presenceState();
      const all: Collaborator[] = [];
      Object.values(state).forEach((arr: any) => {
        arr.forEach((u: any) => {
          if (u.userId && u.userId !== currentUser.id) {
            all.push({
              userId: u.userId,
              name: u.name || "Anonim",
              initials: u.initials || buildInitials(u.name || "?"),
              avatarUrl: u.avatarUrl || null,
            });
          }
        });
      });
      const unique = Array.from(
        new Map(all.map((c) => [c.userId, c])).values()
      );
      setCollaborators(unique);
      console.log("[LiveSync] 👥 online:", unique.length + 1);
    });

    /* Content broadcast */
    channel.on("broadcast", { event: "content" }, ({ payload }: any) => {
      console.log("[LiveSync] 📥 received:", {
        from: payload?.userId,
        myId: currentUser.id,
        codeLen: payload?.code?.length,
      });

      if (!payload || payload.userId === currentUser.id) return;

      console.log("[LiveSync] 📥 applying content:", payload.code?.length);

      applyingRemoteRef.current = true;
      setCode(payload.code);
      setOriginalCode(payload.code);
      setDirty(false);
      setRemoteEditing(true);

      setTimeout(() => {
        applyingRemoteRef.current = false;
      }, 200);

      if (remoteIndicatorTimerRef.current) {
        clearTimeout(remoteIndicatorTimerRef.current);
      }
      remoteIndicatorTimerRef.current = setTimeout(() => {
        setRemoteEditing(false);
      }, 2000);
    });

    /* Cursor broadcast */
    channel.on("broadcast", { event: "cursor" }, ({ payload }: any) => {
      if (!payload || payload.userId === currentUser.id) return;
      setRemoteCursors((prev) => ({
        ...prev,
        [payload.userId]: {
          userId: payload.userId,
          name: payload.name || "Anonim",
          initials: payload.initials || "??",
          line: payload.line || 1,
          column: payload.column || 1,
          updatedAt: Date.now(),
        },
      }));
    });

    /* Subscribe */
    channel.subscribe((status: string) => {
      console.log("[LiveSync] 📡 status:", status);
      if (status === "SUBSCRIBED") {
        connectedRef.current = true;
        channel
          .track({
            userId: currentUser.id,
            name: currentUserName,
            initials: buildInitials(currentUserName),
            avatarUrl: currentUserAvatar,
          })
          .then(() => console.log("[LiveSync] ✅ tracked"));
      } else if (status === "CLOSED" || status === "CHANNEL_ERROR") {
        connectedRef.current = false;
      }
    });

    /* Polling fallback — pakai ref biar tidak stale */
    const pollId = setInterval(async () => {
      if (dirtyRef.current) return;
      if (applyingRemoteRef.current) return;

      try {
        const fresh = await getNote(noteId);
        if (!fresh) return;

        const freshContent = fresh.content || "";
        if (freshContent === codeRef.current) return;
        if (freshContent.length < 3) return;

        console.log(
          "[LiveSync] 🔄 polling DB:",
          freshContent.length,
          "vs local:",
          codeRef.current.length
        );

        applyingRemoteRef.current = true;
        setCode(freshContent);
        setOriginalCode(freshContent);
        setRemoteEditing(true);

        setTimeout(() => {
          applyingRemoteRef.current = false;
        }, 200);

        if (remoteIndicatorTimerRef.current) {
          clearTimeout(remoteIndicatorTimerRef.current);
        }
        remoteIndicatorTimerRef.current = setTimeout(() => {
          setRemoteEditing(false);
        }, 2000);
      } catch (err) {
        console.warn("[LiveSync] polling error:", err);
      }
    }, POLL_INTERVAL);

    return () => {
      clearInterval(pollId);
      connectedRef.current = false;
      if (broadcastTimerRef.current) clearTimeout(broadcastTimerRef.current);
      if (cursorTimerRef.current) clearTimeout(cursorTimerRef.current);
      if (remoteIndicatorTimerRef.current)
        clearTimeout(remoteIndicatorTimerRef.current);
      supabase.removeChannel(channel);
      channelRef.current = null;
      setCollaborators([]);
      setRemoteEditing(false);
      setRemoteCursors({});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noteId, currentUser?.id]);

  /* ============================================================
     BROADCAST CONTENT
     ============================================================ */
  const broadcastContent = useCallback(
    (newCode: string) => {
      if (!channelRef.current) {
        console.log("[LiveSync] ⚠️ no channel ref");
        return;
      }

      if (broadcastTimerRef.current) {
        clearTimeout(broadcastTimerRef.current);
      }
      broadcastTimerRef.current = setTimeout(() => {
        try {
          channelRef.current?.send({
            type: "broadcast",
            event: "content",
            payload: {
              userId: currentUser?.id,
              code: newCode,
            },
          });
          console.log("[LiveSync] 📤", newCode.length, "chars");
        } catch (err) {
          console.warn("[LiveSync] send error:", err);
        }
      }, BROADCAST_DELAY);
    },
    [currentUser?.id]
  );

  /* ============================================================
     BROADCAST CURSOR
     ============================================================ */
  const broadcastCursor = useCallback(() => {
    if (!channelRef.current || !currentUser?.id) return;

    const textarea = document.getElementById(
      "notepad-editor"
    ) as HTMLTextAreaElement | null;
    if (!textarea) return;

    const pos = textarea.selectionStart ?? 0;
    const value = textarea.value || "";
    const before = value.substring(0, pos);
    const line = before.split("\n").length;
    const column = pos - before.lastIndexOf("\n");

    if (
      lastCursorRef.current.line === line &&
      lastCursorRef.current.column === column
    ) {
      return;
    }
    lastCursorRef.current = { line, column };

    if (cursorTimerRef.current) clearTimeout(cursorTimerRef.current);
    cursorTimerRef.current = setTimeout(() => {
      try {
        channelRef.current?.send({
          type: "broadcast",
          event: "cursor",
          payload: {
            userId: currentUser.id,
            name: currentUserName,
            initials: buildInitials(currentUserName),
            line,
            column,
          },
        });
        console.log("[LiveSync] 📤 cursor", line, column);
      } catch {}
    }, CURSOR_DELAY);
  }, [currentUser?.id, currentUserName]);

  useEffect(() => {
    const textarea = document.getElementById("notepad-editor");
    if (!textarea) return;

    const handler = () => broadcastCursor();
    textarea.addEventListener("keyup", handler);
    textarea.addEventListener("click", handler);

    return () => {
      textarea.removeEventListener("keyup", handler);
      textarea.removeEventListener("click", handler);
    };
  }, [broadcastCursor]);

  /* ============================================================
     AUTOSAVE
     ============================================================ */
  useEffect(() => {
    if (!isExistingFile && !hideSave) return;
    if (!dirty) return;
    if (!code.trim()) return;
    if (skipNextAutosaveRef.current) {
      skipNextAutosaveRef.current = false;
      return;
    }

    const filenameToSave =
      initialData?.filename || filename || "untitled.txt";
    if (!filenameToSave) return;

    const t = setTimeout(async () => {
      try {
        setSaveStatus("saving");
        console.log("[LiveSync] 💾 autosave to DB:", code.length, "chars");
        await onSave(filenameToSave, code);
        setOriginalCode(code);
        setDirty(false);
        setSaveStatus("saved");
        setTimeout(() => {
          setSaveStatus((s) => (s === "saved" ? "idle" : s));
        }, 2000);
      } catch (err) {
        console.error("[Notepad] autosave error:", formatError(err));
        setSaveStatus("error");
      }
    }, AUTOSAVE_DELAY);

    return () => clearTimeout(t);
  }, [
    code,
    dirty,
    isExistingFile,
    hideSave,
    initialData?.filename,
    filename,
    onSave,
  ]);

  /* ============================================================
     TOOLBAR
     ============================================================ */
  const handleClose = () => {
    if (dirty && code.trim()) {
      if (!confirm("Ada perubahan yang belum disimpan. Tutup saja?")) return;
    }
    /* ⚡ User sengaja tutup → clear persisted state */
    clearNotepadState();
    onClose();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      alert("Gagal menyalin");
    }
  };

  const handleClear = () => {
    if (!code.trim()) return;
    if (!confirm("Kosongkan isi notepad?")) return;
    setCode("");
    setDirty(false);
    broadcastContent("");
  };

  const handleDownload = () => {
    if (!code.trim()) {
      alert("Belum ada isi untuk diunduh");
      return;
    }
    const blob = new Blob([code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `notepad-${Date.now()}.${EXT_MAP[language]}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDiscardChanges = () => {
    if (!diffStats.hasChanges) return;
    if (!confirm("Batalkan semua perubahan yang belum disimpan?")) return;
    setCode(originalCode);
    setDirty(false);
    broadcastContent(originalCode);
  };

  const openSaveDialog = () => {
    if (!code.trim()) {
      alert("Belum ada kode untuk disimpan");
      return;
    }
    if (initialData?.filename) {
      setFilename(initialData.filename);
      setSaveOpen(true);
      return;
    }
    const stamp = new Date()
      .toISOString()
      .slice(0, 19)
      .replace(/[:T]/g, "-");
    setFilename(`snippet-${stamp}.${EXT_MAP[language]}`);
    setSaveOpen(true);
  };

  const handleSaveConfirm = async () => {
    const trimmed = filename.trim();
    if (!trimmed) {
      alert("Nama file tidak boleh kosong");
      return;
    }
    if (!code.trim()) {
      alert("Editor kosong — tidak ada yang bisa disimpan");
      return;
    }

    setSaving(true);
    try {
      await onSave(trimmed, code);
      setOriginalCode(code);
      setDirty(false);
      setSaveOpen(false);
      setSaveStatus("saved");
      setTimeout(() => {
        setSaveStatus((s) => (s === "saved" ? "idle" : s));
      }, 2000);
    } catch (err) {
      alert(`Gagal menyimpan:\n\n${formatError(err)}`);
    } finally {
      setSaving(false);
    }
  };

  /* ============================================================
     RUN
     ============================================================ */
  const runPython = async () => {
    try {
      if (!pyodideRef.current) {
        setPyLoading(true);
        setOutput([{ type: "info", text: "⏳ Memuat Python runtime..." }]);
        const py = await loadPyodideFromCDN();
        pyodideRef.current = py;
        setOutput([
          { type: "info", text: "✓ Python siap. Menjalankan..." },
        ]);
        setPyLoading(false);
      } else {
        setOutput([{ type: "info", text: "Menjalankan kode..." }]);
      }

      const py = pyodideRef.current;
      const logs: OutputLine[] = [];
      py.setStdout({
        batched: (t: string) => logs.push({ type: "log", text: t }),
      });
      py.setStderr({
        batched: (t: string) => logs.push({ type: "error", text: t }),
      });
      await py.runPythonAsync(code);
      setOutput((prev) => [
        ...prev.filter((p) => p.type === "info"),
        ...logs,
      ]);
    } catch (err) {
      setOutput((prev) => [
        ...prev.filter((p) => p.type === "info"),
        { type: "error", text: formatError(err) },
      ]);
      setPyLoading(false);
    }
  };

  const runJavaScript = () => {
    workerRef.current?.terminate();
    const execCode =
      language === "typescript" ? stripTypeScript(code) : code;

    const workerSource = `
      function formatArg(a) {
        if (a === undefined) return 'undefined';
        if (a === null) return 'null';
        if (typeof a === 'object') {
          try { return JSON.stringify(a, null, 2); } catch { return String(a); }
        }
        return String(a);
      }
      self.console = {
        log:   (...a) => self.postMessage({ type: 'log',   text: a.map(formatArg).join(' ') }),
        error: (...a) => self.postMessage({ type: 'error', text: a.map(formatArg).join(' ') }),
        warn:  (...a) => self.postMessage({ type: 'warn',  text: a.map(formatArg).join(' ') }),
        info:  (...a) => self.postMessage({ type: 'info',  text: a.map(formatArg).join(' ') }),
      };
      try {
        ${execCode}
        self.postMessage({ type: 'done' });
      } catch (e) {
        self.postMessage({ type: 'error', text: (e && e.message) ? e.message : String(e) });
        self.postMessage({ type: 'done' });
      }
    `;

    const blob = new Blob([workerSource], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);
    workerRef.current = worker;

    const timeout = setTimeout(() => {
      setOutput((prev) => [...prev, { type: "error", text: "⏱ Timeout" }]);
      worker.terminate();
      URL.revokeObjectURL(url);
      workerRef.current = null;
      setRunning(false);
    }, 5000);

    worker.onmessage = (e) => {
      const { type, text } = e.data;
      if (type === "done") {
        clearTimeout(timeout);
        worker.terminate();
        URL.revokeObjectURL(url);
        workerRef.current = null;
        setRunning(false);
      } else {
        setOutput((prev) => [...prev, { type, text }]);
      }
    };

    worker.onerror = (e) => {
      clearTimeout(timeout);
      setOutput((prev) => [
        ...prev,
        { type: "error", text: e.message || "Error" },
      ]);
      worker.terminate();
      URL.revokeObjectURL(url);
      workerRef.current = null;
      setRunning(false);
    };
  };

  const runCode = async () => {
    if (!code.trim() || running) return;
    setOutput([]);
    setPreviewHtml(null);
    setOutputOpen(true);
    setRunning(true);

if (language === "python") {
  await runPython();
  setRunning(false);
  return;
}

/* ⚡ HTML / CSS / JS → coba preview terkoneksi dengan sibling HTML */
if (
  language === "html" ||
  language === "css" ||
  language === "javascript" ||
  language === "typescript"
) {
  const connectedPreview = buildConnectedPreview(
    code,
    initialData?.filename || "",
    language,
    siblingFiles
  );

  if (connectedPreview) {
    setPreviewHtml(connectedPreview);
    setRunning(false);
    return;
  }
  /* JS tanpa HTML sibling → fallback run di worker */
  if (language === "javascript" || language === "typescript") {
    runJavaScript();
    return;
  }
}
    if (language === "json") {
      try {
        const parsed = JSON.parse(code);
        setOutput([
          { type: "info", text: "✓ JSON valid" },
          { type: "log", text: JSON.stringify(parsed, null, 2) },
        ]);
      } catch (e) {
        setOutput([{ type: "error", text: `✗ ${formatError(e)}` }]);
      }
      setRunning(false);
      return;
    }
    setOutput([
      { type: "warn", text: `Run tidak didukung untuk ${language}.` },
    ]);
    setRunning(false);
  };

  const clearOutput = () => {
    setOutput([]);
    setPreviewHtml(null);
    setPreviewMaximized(false);
  };

  return (
    <div
      ref={panelRef}
      className={
        embedded
          ? "flex h-full w-full flex-col overflow-hidden bg-[#0a0a0a]"
          : "mt-4 flex h-[640px] flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0a0a0a]"
      }
    >
      {/* HEADER */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/5 bg-[#0a0a0a] px-3 py-2.5">
        {/* LEFT */}
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center text-white">
            <Code size={18} strokeWidth={1.6} />
          </div>
          <div className="min-w-0">
            <h3 className="flex items-center gap-1.5 truncate text-[13px] font-bold text-white">
              {initialData?.filename ? initialData.filename : "Notepad"}

              {saveStatus === "saving" && (
                <Loader2
                  size={11}
                  className="shrink-0 animate-spin text-gray-500"
                />
              )}
              {saveStatus === "saved" && (
                <span className="shrink-0 text-[10px] font-medium text-emerald-400">
                  ✓
                </span>
              )}
              {saveStatus === "error" && (
                <span className="shrink-0 text-[10px] font-medium text-red-400">
                  !
                </span>
              )}
              {saveStatus === "idle" && dirty && !remoteEditing && (
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
              )}
              {remoteEditing && (
                <span className="shrink-0 text-[10px] font-semibold text-blue-400">
                  LIVE
                </span>
              )}

              {diffStats.hasChanges && !remoteEditing && (
                <>
                  <span className="shrink-0 text-[10px] font-bold text-emerald-400">
                    +{diffStats.added}
                  </span>
                  {diffStats.removed > 0 && (
                    <span className="shrink-0 text-[10px] font-bold text-red-400">
                      −{diffStats.removed}
                    </span>
                  )}
                </>
              )}
            </h3>
            <p className="flex items-center gap-1 truncate text-[9px] text-gray-500">
              {folderName ? (
                <>
                  <Folder size={8} strokeWidth={2} />
                  <span className="font-medium">{folderName}</span>
                  <span className="text-gray-700">·</span>
                </>
              ) : (
                <>
                  <span className="font-medium">Umum</span>
                  <span className="text-gray-700">·</span>
                </>
              )}
              <span>
                {code.length} · {code.split("\n").length} baris
              </span>
{(isExistingFile || hideSave) && (
  <>
    <span className="text-gray-700">·</span>
    <span className="text-emerald-500">Auto-save</span>
  </>
)}
{/* ⚡ Indicator file terkoneksi dalam folder */}
{siblingFiles.length > 0 && (
  <>
    <span className="text-gray-700">·</span>
    <span
      className="flex items-center gap-0.5 text-blue-400"
      title={`Terkoneksi: ${siblingFiles
        .map((s) => s.title)
        .join(", ")}`}
    >
      🔗 {siblingFiles.length} file
    </span>
  </>
)}
            </p>
          </div>
        </div>

        {/* RIGHT */}
        <div className="flex shrink-0 items-center gap-1">
          {collaborators.length > 0 && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowCollabList((v) => !v)}
                className="flex h-7 items-center gap-1 rounded-md border border-white/10 bg-white/[0.03] px-2 text-[10px] font-medium text-gray-300 transition hover:bg-white/[0.06] hover:text-white"
              >
                <Users size={11} />
                {collaborators.length}
              </button>

              {showCollabList && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowCollabList(false)}
                  />
                  <div className="absolute right-0 top-full z-50 mt-1 w-56 overflow-hidden rounded-lg border border-white/10 bg-[#1a1a1a] shadow-xl">
                    <div className="border-b border-white/5 bg-white/[0.02] px-3 py-2">
                      <p className="text-[9px] font-medium uppercase tracking-wider text-gray-500">
                        Sedang mengedit
                      </p>
                    </div>
                    <div className="max-h-48 overflow-y-auto p-1.5">
                      {collaborators.map((c) => (
                        <div
                          key={c.userId}
                          className="flex items-center gap-2 rounded-md px-2 py-1.5"
                        >
                          {c.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={c.avatarUrl}
                              alt={c.name}
                              className="h-6 w-6 shrink-0 rounded-full object-cover"
                            />
                          ) : (
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-white/20 to-white/5 text-[9px] font-bold text-white ring-1 ring-white/10">
                              {c.initials}
                            </span>
                          )}
                          <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-gray-200">
                            {c.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {Object.values(remoteCursors)
            .slice(0, 2)
            .map((c) => (
              <div
                key={c.userId}
                className="flex h-7 items-center gap-1 rounded-md border border-blue-500/30 bg-blue-500/10 px-2 text-[10px] font-medium text-blue-300"
                title={`${c.name} — baris ${c.line}, kolom ${c.column}`}
              >
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-blue-500 text-[8px] font-bold text-white">
                  {c.initials}
                </span>
                <span>
                  {c.line}:{c.column}
                </span>
              </div>
            ))}

          <div className="relative">
            <select
              value={language}
              onChange={(e) =>
                setLanguage(e.target.value as NotepadLanguage)
              }
              className="h-7 appearance-none rounded-md border border-white/10 bg-white/[0.03] pl-2.5 pr-6 text-[10px] font-medium text-gray-300 transition hover:bg-white/[0.06] focus:border-white/30 focus:outline-none"
            >
              {NOTEPAD_LANGUAGES.map((l) => (
                <option key={l.id} value={l.id} className="bg-[#1a1a1a] text-white">
                  {l.label}
                </option>
              ))}
            </select>
            <ChevronRight
              size={10}
              className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 rotate-90 text-gray-500"
            />
          </div>

          <button
            onClick={() => void runCode()}
            disabled={!code.trim() || running}
            className="flex h-7 items-center gap-1 rounded-md bg-emerald-600 px-2.5 text-[10px] font-medium text-white transition hover:bg-emerald-500 disabled:opacity-40"
          >
            {running ? (
              <Loader2 size={11} className="animate-spin" />
            ) : (
              <>
                <Play size={10} fill="currentColor" /> Run
              </>
            )}
          </button>

          {!hideSave && (
            <button
              onClick={openSaveDialog}
              disabled={!code.trim() || saving}
              className="flex h-7 items-center gap-1 rounded-md bg-white px-2.5 text-[10px] font-medium text-black transition hover:bg-gray-200 disabled:opacity-40"
              title="Simpan"
            >
              <Save size={11} />
            </button>
          )}

          {diffStats.hasChanges && !remoteEditing && (
            <button
              onClick={handleDiscardChanges}
              className="flex h-7 items-center gap-1 rounded-md border border-red-500/30 bg-red-500/10 px-2 text-[10px] font-medium text-red-300 transition hover:bg-red-500/20"
              title="Reset perubahan"
            >
              <X size={11} />
            </button>
          )}

          <button
            onClick={handleCopy}
            disabled={!code}
            className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
            title="Copy"
          >
            {copied ? (
              <span className="text-[11px] font-bold text-emerald-400">
                ✓
              </span>
            ) : (
              <Copy size={13} />
            )}
          </button>

          <button
            onClick={handleDownload}
            disabled={!code}
            className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
            title="Unduh"
          >
            <Archive size={13} />
          </button>

          <button
            onClick={handleClear}
            disabled={!code}
            className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-40"
            title="Bersihkan"
          >
            <Trash2 size={13} />
          </button>

          <button
            onClick={handleClose}
            className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition hover:bg-white/10 hover:text-white"
            title="Tutup"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* BODY — Editor */}
      <div className="flex min-h-0 flex-1 flex-col">
        {!previewMaximized && (
          <div
            className={`relative min-h-0 flex-1 overflow-auto bg-[#0a0a0a] ${
              outputOpen ? "border-b border-white/5" : ""
            }`}
          >
<Editor
  value={code}
  onValueChange={(value) => {
    if (applyingRemoteRef.current) return;
    setCode(value);
    setDirty(true);
    broadcastContent(value);
    setNavPreviewHtml(null);   /* ⚡ TAMBAH */
  }}
              highlight={(value) =>
                highlightWithDiff(value, language, originalCode)
              }
              padding={16}
              textareaId="notepad-editor"
              placeholder={`// File baru\n// Tulis kode, pilih bahasa, lalu klik Run`}
              className="notepad-editor min-h-full"
              style={{
                fontFamily:
                  'ui-monospace, SFMono-Regular, Menlo, Monaco, "Cascadia Mono", "Roboto Mono", monospace',
                fontSize: 13,
                lineHeight: 1.6,
                minHeight: "100%",
              }}
              textareaClassName="focus:outline-none"
            />
          </div>
        )}

        {/* Output / Preview panel */}
        {outputOpen && (
          <div
            className={`flex shrink-0 flex-col bg-[#0a0a0a] ${
              previewMaximized ? "min-h-0 flex-1" : "h-[240px]"
            }`}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-white/5 bg-[#0a0a0a] px-3 py-1.5">
              <span className="text-[11px] font-semibold text-gray-300">
                {previewHtml ? "Preview" : "Output"}
              </span>
              <div className="flex items-center gap-0.5">
                {previewHtml && (
                  <button
                    onClick={() => setSplitViewOpen(true)}
                    className="flex h-6 w-6 items-center justify-center rounded text-gray-400 hover:bg-white/10 hover:text-white"
                    title="Split view — edit & preview"
                    aria-label="Split view"
                  >
                    <Maximize2 size={12} />
                  </button>
                )}

                <button
                  onClick={clearOutput}
                  className="flex h-6 items-center rounded px-2 text-[10px] font-medium text-gray-400 hover:bg-white/10 hover:text-white"
                >
                  Clear
                </button>
                <button
                  onClick={() => {
                    setOutputOpen(false);
                    setPreviewMaximized(false);
                  }}
                  className="flex h-6 w-6 items-center justify-center rounded text-gray-400 hover:bg-white/10 hover:text-white"
                >
                  <X size={12} />
                </button>
              </div>
            </div>

<div className="relative min-h-0 flex-1 overflow-auto">
  {navPreviewHtml || previewHtml ? (
    <iframe
      title="preview"
      srcDoc={navPreviewHtml || previewHtml || ""}
      sandbox="allow-scripts allow-forms allow-modals"
      className="h-full w-full border-0 bg-white"
    />
  ) : (
                <div className="p-3 font-mono text-[11px] leading-relaxed">
                  {output.length === 0 && !running && (
                    <p className="italic text-gray-500">
                      Tidak ada output.
                    </p>
                  )}
                  {output.map((o, i) => (
                    <div
                      key={i}
                      className={`whitespace-pre-wrap break-all ${
                        o.type === "error"
                          ? "text-red-400"
                          : o.type === "warn"
                          ? "text-amber-400"
                          : o.type === "info"
                          ? "text-blue-400"
                          : "text-gray-300"
                      }`}
                    >
                      {o.text}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* SAVE DIALOG — Dark */}
      {saveOpen && (
        <>
          <div
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm"
            onClick={() => !saving && setSaveOpen(false)}
          />
          <div className="fixed left-1/2 top-1/2 z-[110] w-full max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-white/10 bg-[#1a1a1a] p-5 shadow-2xl">
            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex h-6 w-6 items-center justify-center text-white">
                <Save size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Simpan sebagai Catatan
                </h3>
                <p className="text-[10px] text-gray-500">
                  {folderName ? `Ke folder "${folderName}"` : "Di grup Umum"}
                </p>
              </div>
            </div>

            <input
              autoFocus
              type="text"
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSaveConfirm();
                if (e.key === "Escape" && !saving) setSaveOpen(false);
              }}
              placeholder="nama-file.py"
              className="w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-white placeholder-gray-500 focus:border-white/30 focus:bg-white/[0.06] focus:outline-none"
            />

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSaveOpen(false)}
                disabled={saving}
                className="rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-gray-300 transition-colors hover:bg-white/5 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveConfirm}
                disabled={saving || !filename.trim()}
                className="flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-medium text-black transition-colors hover:bg-gray-200 disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 size={12} className="animate-spin" /> Menyimpan...
                  </>
                ) : (
                  <>
                    <Save size={12} /> Simpan
                  </>
                )}
              </button>
            </div>
          </div>
        </>
      )}

      {/* SPLIT VIEW MODAL — Dark */}
      {splitViewOpen && (
        <div className="fixed inset-0 z-[120] flex flex-col bg-[#0a0a0a]">
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-white/5 bg-[#0a0a0a] px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <Code size={14} className="shrink-0 text-gray-500" />
              <span className="truncate text-[13px] font-semibold text-white">
                {initialData?.filename || "Notepad"}
              </span>
              <span className="text-[10px] text-gray-500">
                · Split view
              </span>
              {dirty && (
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <div className="relative">
                <select
                  value={language}
                  onChange={(e) =>
                    setLanguage(e.target.value as NotepadLanguage)
                  }
                  className="h-7 appearance-none rounded-md border border-white/10 bg-white/[0.03] pl-2.5 pr-6 text-[10px] font-medium text-gray-300 transition hover:bg-white/[0.06] focus:border-white/30 focus:outline-none"
                >
                  {NOTEPAD_LANGUAGES.map((l) => (
                    <option key={l.id} value={l.id} className="bg-[#1a1a1a] text-white">
                      {l.label}
                    </option>
                  ))}
                </select>
                <ChevronRight
                  size={10}
                  className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 rotate-90 text-gray-500"
                />
              </div>

              <button
                onClick={() => setSplitViewOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition hover:bg-white/10 hover:text-white"
                title="Tutup split view"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* Split content */}
          <div className="flex min-h-0 flex-1">
            {/* LEFT — Editor */}
            <div className="flex min-h-0 w-1/2 flex-col border-r border-white/5 bg-[#0a0a0a]">
              <div className="shrink-0 border-b border-white/5 bg-white/[0.02] px-3 py-1">
                <span className="text-[10px] font-medium uppercase tracking-wider text-gray-500">
                  Code
                </span>
              </div>
              <div className="relative min-h-0 flex-1 overflow-auto">
<Editor
  value={code}
  onValueChange={(value) => {
    if (applyingRemoteRef.current) return;
    setCode(value);
    setDirty(true);
    broadcastContent(value);
    setNavPreviewHtml(null);   /* ⚡ kembali ke live preview */
  }}
                  highlight={(value) =>
                    highlightWithDiff(value, language, originalCode)
                  }
                  padding={16}
                  textareaId="notepad-editor-split"
                  placeholder={`// Tulis kode di sini...`}
                  className="notepad-editor min-h-full"
                  style={{
                    fontFamily:
                      'ui-monospace, SFMono-Regular, Menlo, Monaco, "Cascadia Mono", "Roboto Mono", monospace',
                    fontSize: 13,
                    lineHeight: 1.6,
                    minHeight: "100%",
                  }}
                  textareaClassName="focus:outline-none"
                />
              </div>
            </div>

            {/* RIGHT — Live Preview */}
            <div className="flex min-h-0 w-1/2 flex-col bg-[#0a0a0a]">
              <div className="flex shrink-0 items-center justify-between border-b border-white/5 bg-white/[0.02] px-3 py-1">
                <span className="text-[10px] font-medium uppercase tracking-wider text-gray-500">
                  Live Preview
                </span>
                <span className="text-[9px] text-gray-500">
                  update otomatis
                </span>
              </div>

 <div className="relative min-h-0 flex-1 bg-white">
  {navPreviewHtml || livePreviewHtml ? (
    <iframe
      title="live-preview"
      srcDoc={navPreviewHtml || livePreviewHtml || ""}
      sandbox="allow-scripts allow-forms allow-modals"
      className="h-full w-full border-0 bg-white"
    />
  ) : (
                  <div className="flex h-full items-center justify-center bg-[#0a0a0a] p-6 text-center">
                    <div>
                      <p className="text-[12px] font-medium text-gray-400">
                        Preview hanya untuk HTML / CSS
                      </p>
                      <p className="mt-1 text-[10px] text-gray-500">
                        Ganti bahasa di atas untuk lihat live preview
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex shrink-0 items-center justify-between border-t border-white/5 bg-[#0a0a0a] px-4 py-2">
            <span className="text-[10px] text-gray-500">
              {code.length} karakter · {code.split("\n").length} baris
            </span>
            <div className="flex items-center gap-1">
              {diffStats.hasChanges && !remoteEditing && (
                <>
                  <span className="text-[10px] font-bold text-emerald-400">
                    +{diffStats.added}
                  </span>
                  {diffStats.removed > 0 && (
                    <span className="text-[10px] font-bold text-red-400">
                      −{diffStats.removed}
                    </span>
                  )}
                </>
              )}
              {!hideSave && (
                <button
                  onClick={openSaveDialog}
                  disabled={!code.trim() || saving}
                  className="flex h-7 items-center gap-1 rounded-md bg-white px-3 text-[10px] font-medium text-black transition hover:bg-gray-200 disabled:opacity-40"
                >
                  <Save size={11} />
                  Simpan
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}