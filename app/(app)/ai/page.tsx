"use client";

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  Suspense,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { searchJournals } from "@/lib/api";
import { useUser } from "@/lib/hooks/useUser";
import { createClient } from "@/lib/supabase/client";
import {
  sendConnectionRequest,
  cancelConnectionRequest,
} from "@/lib/connectivity";
import {
  importProjectToNotebook,
  createNote,
  updateNote,
  trashNote,
} from "@/lib/notebook";

import {
  GUEST_CHAT_LIMIT,
  CHAT_FALLBACK_TEXT,
  type ChatMessage,
  type UserResult,
  type ApiJournal,
  type BuilderMessage,
  type BuilderLevel,
  type NoteDraftPayload,
  type FolderDraftPayload,
  type DeleteDraftPayload,
  type SearchScope,
  uid,
  isLoopingSearch,
  getGuestCount,
  incrementGuestCount,
  buildChatHistory,
  buildDocumentContext,
  loadSessions,
  saveSessions,
  setCurrentSessionId,
  createNewSession,
  generateSessionTitle,
  type ChatSession,
  parseAllNoteMarkers,
  stripAllNoteMarkers,
  parseAllEditMarkers,
  stripAllEditMarkers,
  parseAllMkdirMarkers,
  stripAllMkdirMarkers,
  parseAllDeleteMarkers,
  stripAllDeleteMarkers,
  detectProjectFolderFromDrafts,
  groupFilesIntoFolder,
  type Attachment,
} from "./_lib";
import {
  SuggestionCard,
  ProfileModal,
  LoginPrompt,
  MessageRenderer,
  HistoryPanel,
} from "./_components";
import { Composer } from "./_components/Composer";
import { DEFAULT_MODEL } from "@/lib/ai/models";

/* ============================================================
   NOTES CACHE
   ============================================================ */
let notesCache: { data: any[]; at: number } | null = null;
const NOTES_CACHE_TTL = 30_000;

async function getNotesCached(): Promise<any[]> {
  const now = Date.now();
  if (notesCache && now - notesCache.at < NOTES_CACHE_TTL) {
    return notesCache.data;
  }
  const { getNotes } = await import("@/lib/notebook");
  const notes = await getNotes(null);
  const data = Array.isArray(notes) ? notes : [];
  notesCache = { data, at: now };
  return data;
}

function invalidateNotesCache() {
  notesCache = null;
}

/* ============================================================
   SAVE HELPERS
   ============================================================ */
const CODE_EXTS = [
  ".html", ".htm", ".css", ".js", ".jsx", ".ts", ".tsx",
  ".py", ".json", ".sql", ".sh", ".txt",
  ".yml", ".yaml", ".toml", ".ini", ".conf", ".env", ".log",
];

function isMarkdownCode(content: string): boolean {
  if (!content) return false;
  const c = content.trim();
  if (c.length < 10) return false;

  if (
    /```(js|ts|tsx|jsx|py|python|bash|sh|sql|json|html|css|go|rs|rb|php|java|kt|swift|c|cpp|cs|yaml|yml|toml|xml|vue|svelte)/i.test(
      c
    )
  ) {
    return true;
  }

  const codeBlockMatches = c.match(/```[\s\S]*?```/g) || [];
  const codeBlockChars = codeBlockMatches.reduce(
    (sum, block) => sum + block.length,
    0
  );
  if (c.length > 0 && codeBlockChars / c.length > 0.3) return true;

  return false;
}

function detectIsCode(title: string, content: string): boolean {
  const lower = (title || "").toLowerCase();

  if (lower.endsWith(".md") || lower.endsWith(".mdx")) {
    return isMarkdownCode(content);
  }

  if (CODE_EXTS.some((ext) => lower.endsWith(ext))) return true;

  return (
    /<!DOCTYPE\s+html/i.test(content) ||
    /<html[\s>]/i.test(content) ||
    /^(def|class|import|from)\s+/m.test(content)
  );
}

function resolveFullTitle(title: string, folder: string | null): string {
  if (!folder) return title;
  return title.startsWith(`${folder}/`) ? title : `${folder}/${title}`;
}

type SaveDraftInput = {
  mode: "create" | "edit";
  title: string;
  content: string;
  editNoteId?: string;
};

async function saveDraft(
  draft: SaveDraftInput,
  folder: string | null
): Promise<string | undefined> {
  const notes = await getNotesCached();

  if (draft.mode === "edit" && draft.editNoteId) {
    const byId = notes.find((n: any) => n.id === draft.editNoteId);
    if (byId) {
      await updateNote(byId.id, {
        title: byId.title,
        content: draft.content,
      });
      return byId.id;
    }
  }

  const fullTitle = resolveFullTitle(draft.title, folder);
  const wanted = fullTitle.trim().toLowerCase();

  const exact = notes.find(
    (n: any) => (n.title || "").trim().toLowerCase() === wanted
  );
  if (exact?.id) {
    await updateNote(exact.id, {
      title: exact.title,
      content: draft.content,
    });
    return exact.id;
  }

  if (!fullTitle.includes("/")) {
    const matches = notes.filter((n: any) =>
      (n.title || "").trim().toLowerCase().endsWith(`/${wanted}`)
    );
    if (matches.length === 1) {
      await updateNote(matches[0].id, {
        title: matches[0].title,
        content: draft.content,
      });
      return matches[0].id;
    }
  }

  const lower = fullTitle.toLowerCase();

  const isPpt =
    lower.includes("ppt") ||
    lower.includes("presentasi") ||
    lower.includes("slide") ||
    lower.includes("powerpoint") ||
    lower.endsWith(".pptx") ||
    lower.endsWith(".ppt") ||
    ((draft.content.match(/#\s*slide\s*\d+/gi) || []).length >= 3);

  const isCode = detectIsCode(fullTitle, draft.content);

  let finalType: "word" | "ppt" | "code" = "word";
  if (isPpt) finalType = "ppt";
  else if (isCode) finalType = "code";

  const created = await createNote(null, fullTitle, draft.content, {
    type: finalType,
  });
  return created?.id;
}
/* ============================================================
   DETECT LANGUAGE — Bahasa user dari pesan terakhir
   ============================================================ */
function detectLanguage(text: string): "id" | "en" | "other" {
  if (!text) return "other";
  const lower = text.toLowerCase();
  const words = lower.split(/\s+/);

  const ID_WORDS = new Set([
    "yang", "dan", "di", "ke", "dari", "dengan", "untuk", "pada",
    "adalah", "ini", "itu", "saya", "kamu", "apa", "bagaimana",
    "cari", "carikan", "buat", "buatkan", "tolong", "bisa", "tidak",
    "ya", "silakan", "mau", "ingin", "punya", "tentang", "terkait",
    "jurnal", "penelitian", "abstrak", "ringkasan", "terjemahkan",
    "bahasa", "indonesia", "dalam", "atau", "juga", "sudah", "belum",
  ]);

  const EN_WORDS = new Set([
    "the", "and", "of", "to", "in", "for", "with", "this", "that",
    "you", "are", "what", "how", "search", "find", "make", "please",
    "can", "not", "want", "about", "journal", "research", "abstract",
    "summary", "translate", "language", "english", "or", "also",
    "have", "has", "will", "from", "with",
  ]);

  let idCount = 0;
  let enCount = 0;

  for (const w of words) {
    if (ID_WORDS.has(w)) idCount++;
    if (EN_WORDS.has(w)) enCount++;
  }

  if (idCount > enCount) return "id";
  if (enCount > idCount) return "en";
  return "other";
}
export default function SearchPage() {
  return (
    <Suspense fallback={<PageFallback />}>
      <SearchContent />
    </Suspense>
  );
}

function PageFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-transparent">
      <Loader2 size={32} className="animate-spin text-gray-400" />
    </div>
  );
}

/* ============================================================
   MAIN
   ============================================================ */
function SearchContent() {
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q");
  const supabase = createClient();
  const { user: me } = useUser();

  /* ---------- STATE ---------- */
  const [scope, setScope] = useState<SearchScope>("jurnal");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [summaryDoneMap, setSummaryDoneMap] = useState<Record<string, boolean>>({});
  const [guestCount, setGuestCount] = useState(0);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [connectionsSet, setConnectionsSet] = useState<Set<string>>(new Set());
  const [pendingSet, setPendingSet] = useState<Set<string>>(new Set());
  const [selectedUser, setSelectedUser] = useState<UserResult | null>(null);
  const [builderProjectName, setBuilderProjectName] = useState("");
  const [userFolders, setUserFolders] = useState<string[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionIdState] = useState<string | null>(null);

  /* ---------- REFS ---------- */
  const builderLogListenerRef = useRef<(() => void) | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesRef = useRef<ChatMessage[]>([]);
  const userScrolledUpRef = useRef(false);
  const prevUserIdRef = useRef<string | null | undefined>(undefined);
  const didMountRef = useRef(false);
  const processedDraftsRef = useRef<Set<string>>(new Set());

  const submitQueryRef = useRef<
    | ((
        q: string,
        scope: SearchScope,
        limit?: number | null,
        forceIntent?: "search" | "chat" | null
      ) => Promise<void>)
    | null
  >(null);

  const isEmpty = messages.length === 0;
  const remainingGuestChats = Math.max(0, GUEST_CHAT_LIMIT - guestCount);

  /* ============================================================
     SYNC MESSAGES REF
     ============================================================ */
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  /* ============================================================
     SESSION PERSIST — debounce 500ms
     ============================================================ */
  useEffect(() => {
    if (!currentSessionId) return;
    if (messages.length === 0) return;

    const hasLoading = messages.some(
      (m) => m.role === "assistant" && "loading" in m && m.loading
    );
    if (hasLoading) return;

    const timer = setTimeout(() => {
      setSessions((prev) => {
        const idx = prev.findIndex((s) => s.id === currentSessionId);
        const now = Date.now();

        let updated: ChatSession[];
        if (idx === -1) {
          const newSession: ChatSession = {
            id: currentSessionId,
            title: generateSessionTitle(messages),
            createdAt: now,
            updatedAt: now,
            messages,
          };
          updated = [newSession, ...prev];
        } else {
          const existing = prev[idx];
          const updatedSession: ChatSession = {
            ...existing,
            title:
              existing.title === "Percakapan baru" ||
              existing.messages.length === 0
                ? generateSessionTitle(messages)
                : existing.title,
            updatedAt: now,
            messages,
          };
          updated = [...prev];
          updated[idx] = updatedSession;
        }

        saveSessions(updated);
        return updated;
      });
    }, 500);

    return () => clearTimeout(timer);
  }, [messages, currentSessionId]);

  /* ============================================================
     INIT SESSION
     ============================================================ */
  useEffect(() => {
    const loaded = loadSessions().filter((s) => s.messages.length > 0);
    const newSession = createNewSession();

    setSessions([newSession, ...loaded]);
    setCurrentSessionIdState(newSession.id);
    setCurrentSessionId(newSession.id);
    setMessages([]);

    prevUserIdRef.current = me?.id ?? null;
    didMountRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ============================================================
     USER SWITCH — reset chat
     ============================================================ */
  useEffect(() => {
    if (!didMountRef.current) return;

    const currentId = me?.id ?? null;
    if (prevUserIdRef.current === currentId) return;
    prevUserIdRef.current = currentId;

    const newSession = createNewSession();

    setSessions((prev) => {
      const cleaned = prev.filter((s) => s.messages.length > 0);
      return [newSession, ...cleaned];
    });

    setCurrentSessionIdState(newSession.id);
    setCurrentSessionId(newSession.id);
    setMessages([]);
    setSummaryDoneMap({});

    try {
      localStorage.removeItem("intent_cache_v1");
    } catch {}

    if (builderLogListenerRef.current) {
      builderLogListenerRef.current();
      builderLogListenerRef.current = null;
    }
  }, [me?.id]);

  /* ============================================================
     GUEST COUNTER
     ============================================================ */
  useEffect(() => {
    if (!me) setGuestCount(getGuestCount());
  }, [me]);

  /* ============================================================
     LOAD SAVED REFS
     ============================================================ */
  useEffect(() => {
    try {
      const raw = localStorage.getItem("saved_refs");
      if (raw) setSavedIds(new Set(JSON.parse(raw)));
    } catch {}
  }, []);

  /* ============================================================
     LOAD FOLDERS
     ============================================================ */
  useEffect(() => {
    (async () => {
      try {
        const { getAllFoldersWithPaths } = await import("@/lib/notebook");
        const dbFolders = await getAllFoldersWithPaths();
        setUserFolders(dbFolders.map((f) => f.path).filter(Boolean));
      } catch (err) {
        console.warn("[AI] load folders error:", err);
        setUserFolders([]);
      }
    })();
  }, []);

  /* ============================================================
     LOAD CONNECTIONS
     ============================================================ */
  const loadConnections = useCallback(async () => {
    if (!me?.id) return;
    try {
      const { data, error } = await supabase
        .from("connections")
        .select("requester_id, addressee_id, status")
        .or(`requester_id.eq.${me.id},addressee_id.eq.${me.id}`);

      if (error) throw error;

      const accepted = new Set<string>();
      const pending = new Set<string>();

      (data ?? []).forEach((c) => {
        const otherId =
          c.requester_id === me.id ? c.addressee_id : c.requester_id;
        if (c.status === "accepted") accepted.add(otherId);
        else if (c.status === "pending") pending.add(otherId);
      });

      setConnectionsSet(accepted);
      setPendingSet(pending);
    } catch (err) {
      console.warn("[Search] load connections error:", err);
    }
  }, [me?.id, supabase]);

  useEffect(() => {
    loadConnections();
  }, [loadConnections]);

  /* ============================================================
     AUTO SCROLL
     ============================================================ */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const onScroll = () => {
      const distanceFromBottom =
        el.scrollHeight - el.scrollTop - el.clientHeight;
      userScrolledUpRef.current = distanceFromBottom > 100;
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (userScrolledUpRef.current) return;

    requestAnimationFrame(() => {
      el.scrollTop = el.scrollHeight;
    });
  }, [messages]);

  /* ============================================================
     URL QUERY AUTO-SUBMIT
     ============================================================ */
  useEffect(() => {
    if (urlQuery && urlQuery.trim() && messages.length === 0) {
      setTimeout(() => submitQuery(urlQuery, "jurnal"), 100);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlQuery]);

  /* ============================================================
     BUILDER HANDLERS
     ============================================================ */
  const updateBuilderMsg = useCallback(
    (msgId: string, patch: Partial<BuilderMessage>) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId && m.role === "assistant" && m.scope === "builder"
            ? { ...m, ...patch }
            : m
        )
      );
    },
    []
  );

  const handleClarifyAnswer = useCallback(
    (msgId: string, answer: string) => {
      const trimmed = answer.trim();
      if (!trimmed) return;

      updateBuilderMsg(msgId, {
        step: "level",
        userClarification: trimmed,
        framework: undefined,
        projectName: "",
        folder: "",
        logs: [],
      });
    },
    [updateBuilderMsg]
  );

  const handlePickLevel = useCallback(
    (msgId: string, level: BuilderLevel) => {
      if (level === "pemula") {
        updateBuilderMsg(msgId, {
          step: "split",
          userLevel: "pemula",
          framework: undefined,
          projectName: "",
          folder: "",
          logs: [],
        });
        return;
      }

      if (level === "general") {
        updateBuilderMsg(msgId, {
          step: "name",
          userLevel: "general",
          framework: "nextjs",
          projectName: "",
          folder: "",
          logs: [],
        });
        return;
      }

      updateBuilderMsg(msgId, {
        step: "framework",
        userLevel: "advanced",
        framework: undefined,
        projectName: "",
        folder: "",
        logs: [],
      });
    },
    [updateBuilderMsg]
  );

  const handlePickSplit = useCallback(
    (msgId: string, mode: "1file" | "multi") => {
      updateBuilderMsg(msgId, {
        step: "name",
        userFileMode: mode,
        framework: mode === "1file" ? "plain-html-1file" : "plain-html-multi",
        projectName: "",
        folder: "",
        logs: [],
      });
    },
    [updateBuilderMsg]
  );

  const handlePickFramework = useCallback(
    (msgId: string, frameworkId: string) => {
      updateBuilderMsg(msgId, {
        step: "name",
        framework: frameworkId,
        projectName: "",
        folder: "",
        logs: [],
      });
      setBuilderProjectName("");
    },
    [updateBuilderMsg]
  );

  const handleSubmitProjectName = useCallback(
    (msgId: string, framework: string) => {
      const name = builderProjectName.trim();
      if (!/^[a-z0-9-_]+$/i.test(name)) {
        alert("Nama project hanya boleh huruf, angka, - dan _");
        return;
      }

      if (framework === "plain-html-1file") {
        const msg = messagesRef.current.find((m) => m.id === msgId);
        const clarification =
          msg && msg.role === "assistant" && msg.scope === "builder"
            ? msg.userClarification
            : null;

        updateBuilderMsg(msgId, {
          step: "done",
          framework: "plain-html-1file",
          userFileMode: "1file",
          projectName: name,
          folder: "notebook",
          logs: [],
        });

        setBuilderProjectName("");

        const prompt = [
          `Buatkan website ${clarification || "sederhana"} dengan nama project "${name}".`,
          `Gunakan HTML + CSS + JS murni tanpa framework.`,
          `SIMPAN SEBAGAI 1 FILE HTML SAJA: "${name}/index.html".`,
          `Semua CSS tulis di dalam tag <style> di <head>.`,
          `Semua JS tulis di dalam tag <script> sebelum </body>.`,
          `JANGAN pisahkan jadi file terpisah (no style.css, no script.js).`,
          `Pastikan file LENGKAP dan bisa langsung dibuka di browser.`,
          `Jangan pakai markdown link di dalam HTML — pakai tag <a href> asli.`,
        ].join(" ");

        setTimeout(() => {
          submitQueryRef.current?.(prompt, "jurnal", null, "chat");
        }, 400);

        return;
      }

      if (framework === "plain-html-multi") {
        const msg = messagesRef.current.find((m) => m.id === msgId);
        const clarification =
          msg && msg.role === "assistant" && msg.scope === "builder"
            ? msg.userClarification
            : null;

        updateBuilderMsg(msgId, {
          step: "done",
          framework: "plain-html-multi",
          userFileMode: "multi",
          projectName: name,
          folder: "notebook",
          logs: [],
        });

        setBuilderProjectName("");

        const prompt = [
          `Buatkan website ${clarification || "sederhana"} dengan nama project "${name}".`,
          `Gunakan HTML + CSS + JS murni tanpa framework.`,
          `PISAH jadi 3 file terpisah di folder "${name}/":`,
          `  - "${name}/index.html" (HTML saja, reference CSS/JS via link/script)`,
          `  - "${name}/style.css" (semua CSS)`,
          `  - "${name}/script.js" (semua JS)`,
          `Setiap file < 2500 karakter.`,
          `Jangan pakai markdown link di dalam HTML — pakai tag <a href> asli.`,
        ].join(" ");

        setTimeout(() => {
          submitQueryRef.current?.(prompt, "jurnal", null, "chat");
        }, 400);

        return;
      }

      updateBuilderMsg(msgId, {
        step: "folder",
        framework,
        projectName: name,
        folder: "",
        logs: [],
      });
      setBuilderProjectName("");
    },
    [builderProjectName, updateBuilderMsg]
  );

  const handlePickFolder = useCallback(
    async (msgId: string, framework: string, projectName: string) => {
      const api = window.electronAPI;
      if (!api?.isElectron) {
        alert("Fitur ini butuh desktop app (Electron)");
        return;
      }

      const folder = await api.selectFolder();
      if (!folder) return;

      updateBuilderMsg(msgId, {
        step: "generating",
        framework,
        projectName,
        folder,
        logs: [`📁 Membuat ${projectName} di ${folder}\n\n`],
      });

      if (builderLogListenerRef.current) {
        builderLogListenerRef.current();
      }

      const cleanup = api.onGenerateLog((data) => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msgId && m.role === "assistant" && m.scope === "builder"
              ? {
                  ...(m as BuilderMessage),
                  logs: [...(m as BuilderMessage).logs, data.text],
                }
              : m
          )
        );
      });
      builderLogListenerRef.current = cleanup;

      try {
        const res = await api.generateProject({
          framework,
          projectName,
          targetDir: folder,
        });

        let importSummary = { success: 0, failed: 0 };
        try {
          const scan = await api.scanProject(res.projectPath);
          if (scan.success && scan.tree) {
            const imp = await importProjectToNotebook({
              folderName: scan.tree.rootName,
              files: scan.tree.files,
            });
            importSummary = { success: imp.success, failed: imp.failed };

            try {
              const { createFolder, findFolderByName } = await import(
                "@/lib/notebook"
              );
              const existing = await findFolderByName(scan.tree.rootName, null);
              if (!existing) {
                await createFolder(scan.tree.rootName, "blue", null);
              }
            } catch (err) {
              console.warn("[Builder] save folder to DB error:", err);
            }
          }
        } catch (err) {
          console.warn("[Builder] import error:", err);
        }

        updateBuilderMsg(msgId, {
          step: "done",
          framework,
          projectName,
          folder,
          logs: [],
          projectPath: res.projectPath,
          importSummary,
        });
      } catch (err: any) {
        updateBuilderMsg(msgId, {
          step: "error",
          framework,
          projectName,
          folder,
          logs: [],
          errorText: err?.message || "Generate gagal",
        });
      } finally {
        if (builderLogListenerRef.current) {
          builderLogListenerRef.current();
          builderLogListenerRef.current = null;
        }
      }
    },
    [updateBuilderMsg]
  );

  /* ============================================================
     SUBMIT QUERY — CORE
     ============================================================ */
  const submitQuery = useCallback(
    async (
      q: string,
      searchScope: SearchScope,
      initialLimit?: number | null,
      forceIntent?: "search" | "chat" | null,
      attachments?: Attachment[]
    ) => {
      const trimmed = q.trim();
      if (!trimmed) return;

      if (isStreaming) {
        console.warn("[chat] Already streaming, blocking new request");
        return;
      }

      setIsStreaming(true);

      const userMsg: ChatMessage = {
        id: uid(),
        role: "user",
        text: trimmed,
        scope: searchScope,
        attachments:
          attachments && attachments.length > 0 ? attachments : undefined,
      };

      const assistantId = uid();
      const thinkingMsg: ChatMessage = {
        id: assistantId,
        role: "assistant",
        scope: "chat",
        text: "",
        loading: true,
      };

      setMessages((prev) => [...prev, userMsg, thinkingMsg]);

      /* Guest limit */
      if (!me) {
        const current = getGuestCount();
        if (current >= GUEST_CHAT_LIMIT) {
          setShowLoginPrompt(true);
          setMessages((prev) =>
            prev.filter((m) => m.id !== userMsg.id && m.id !== assistantId)
          );
          setIsStreaming(false);
          return;
        }
        setGuestCount(incrementGuestCount());
      }

      const priorMessages = messagesRef.current;

      /* Builder inline answer */
      const lastAssistantMsg = [...priorMessages]
        .reverse()
        .find((m) => m.role === "assistant");

      if (
        !forceIntent &&
        lastAssistantMsg &&
        lastAssistantMsg.role === "assistant" &&
        lastAssistantMsg.scope === "builder" &&
        (lastAssistantMsg.step === "clarify" || lastAssistantMsg.step === "level")
      ) {
        const userAnswer = trimmed;
        const targetMsgId = lastAssistantMsg.id;

        setMessages((prev) =>
          prev.filter((m) => m.id !== userMsg.id && m.id !== assistantId)
        );

        if (lastAssistantMsg.step === "clarify") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === targetMsgId &&
              m.role === "assistant" &&
              m.scope === "builder"
                ? {
                    ...m,
                    step: "level" as const,
                    userClarification: userAnswer,
                    framework: undefined,
                    projectName: "",
                    folder: "",
                    logs: [],
                  }
                : m
            )
          );
          setIsStreaming(false);
          return;
        }

        if (lastAssistantMsg.step === "level") {
          const lower = userAnswer.toLowerCase();
          let level: BuilderLevel = "general";

          if (
            /\b(pemula|beginner|dasar|basic|simple|sederhana|baru|awam|gampang|mudah)\b/.test(
              lower
            )
          ) {
            level = "pemula";
          } else if (
            /\b(advanced|lanjutan|pro|expert|ahli|mahir|kompleks)\b/.test(lower)
          ) {
            level = "advanced";
          }

          const nextStep = level === "advanced" ? "framework" : "name";
          const nextFramework =
            level === "pemula" ? "plain-html" : level === "general" ? "nextjs" : undefined;

          setMessages((prev) =>
            prev.map((m) =>
              m.id === targetMsgId &&
              m.role === "assistant" &&
              m.scope === "builder"
                ? {
                    ...m,
                    step: nextStep as any,
                    userLevel: level,
                    framework: nextFramework,
                    projectName: "",
                    folder: "",
                    logs: [],
                  }
                : m
            )
          );
          setIsStreaming(false);
          return;
        }
      }

      /* Build context */
      const intent: "search" | "chat" = forceIntent === "search" ? "search" : "chat";

      const notesResult = await (async () => {
        try {
          return await getNotesCached();
        } catch {
          return [];
        }
      })();

      const contextParts: string[] = [];
      const folderSet = new Set<string>();

      if (Array.isArray(notesResult)) {
        notesResult.forEach((n: any) => {
          const title = (n.title || "").trim();
          const lastSlash = title.lastIndexOf("/");
          if (lastSlash > 0) {
            const fullPath = title.slice(0, lastSlash).trim();
            const parts = fullPath.split("/");
            for (let i = 1; i <= parts.length; i++) {
              folderSet.add(parts.slice(0, i).join("/"));
            }
          }
        });
      }

      try {
        const { getAllFoldersWithPaths } = await import("@/lib/notebook");
        const dbFolders = await getAllFoldersWithPaths();
        dbFolders.forEach((f) => {
          if (f.path) {
            const parts = f.path.split("/");
            for (let i = 1; i <= parts.length; i++) {
              folderSet.add(parts.slice(0, i).join("/"));
            }
          }
        });
      } catch (err) {
        console.warn("[AI] load db folders error:", err);
      }

      if (folderSet.size > 0) {
        contextParts.push(
          `[DAFTAR FOLDER: ${Array.from(folderSet).sort().join(" | ")}]`
        );
      }

      if (Array.isArray(notesResult) && notesResult.length > 0) {
        const MAX_NOTES = 20;
        const MAX_TITLE_LEN = 80;
        const MAX_CONTENT_PER_NOTE = 2000;
        const MAX_TOTAL_CONTENT = 12000;

        const list = notesResult
          .slice(0, MAX_NOTES)
          .map((n: any) => {
            const title = (n.title || "Tanpa judul").slice(0, MAX_TITLE_LEN);
            return `${n.id}:"${title}"`;
          })
          .join(" | ");
        contextParts.push(`[DAFTAR DOKUMEN: ${list}]`);

        const lowerQuery = trimmed.toLowerCase();
        const wantsAllFiles =
          /\b(semua|seluruh|all)\s+(file|dokumen|catatan|isinya)/i.test(trimmed) ||
          /\b(cek|lihat|baca|liat|periksa)\s+(semua|seluruh|all)/i.test(trimmed);

        let contentFiles: any[] = [];

        try {
          const { getNote } = await import("@/lib/notebook");
          let toFetch: any[] = [];

          if (wantsAllFiles) {
            toFetch = notesResult.slice(0, 8);
          } else {
            const candidates = notesResult.filter((n: any) => {
              const title = (n.title || "").toLowerCase();
              const filename = title.split("/").pop() || title;
              const filenameNoExt = filename.replace(/\.[a-z0-9]+$/, "");
              if (filename.length < 3) return false;
              return (
                lowerQuery.includes(filename) ||
                (filenameNoExt.length >= 3 &&
                  lowerQuery.includes(filenameNoExt))
              );
            });

            toFetch = candidates.length > 0 ? candidates.slice(0, 5) : notesResult.slice(0, 5);
          }

          const fetched = await Promise.all(
            toFetch.map(async (n: any) => {
              try {
                const detail = await getNote(n.id);
                return { id: n.id, title: n.title, content: detail?.content || "" };
              } catch (err) {
                return { id: n.id, title: n.title, content: "" };
              }
            })
          );

          contentFiles = fetched.filter((f) => f.content && f.content.length > 0);
        } catch (err) {
          console.warn("[AI] fetch content block error:", err);
        }

        let totalContentLen = 0;
        const contentBlocks: string[] = [];

        for (const n of contentFiles) {
          if (totalContentLen >= MAX_TOTAL_CONTENT) break;
          if (!n.content || n.content.length === 0) continue;

          const title = (n.title || "Tanpa judul").slice(0, MAX_TITLE_LEN);
          const remaining = MAX_TOTAL_CONTENT - totalContentLen;
          const maxLen = Math.min(MAX_CONTENT_PER_NOTE, remaining);

          let content = n.content;
          let truncated = false;
          if (content.length > maxLen) {
            content = content.slice(0, maxLen);
            truncated = true;
          }

          totalContentLen += content.length;

          contentBlocks.push(
            `--- FILE "${title}" (id:${n.id}) ---\n${content}${
              truncated ? "\n[... terpotong ...]" : ""
            }`
          );
        }

        if (contentBlocks.length > 0) {
          contextParts.push(
            `[ISI FILE YANG RELEVAN — untuk analisa/cek isi, PAKAI data ini]:\n\n${contentBlocks.join(
              "\n\n"
            )}`
          );
        }
      }

      const contextHint =
        contextParts.length > 0
          ? contextParts.join("\n\n").slice(0, 4000)
          : undefined;

      /* Attachments → API format */
      const apiAttachments: { mimeType: string; data: string }[] = [];
      if (attachments && attachments.length > 0) {
        for (const att of attachments) {
          if (att.kind !== "image") continue;
          const commaIdx = att.data.indexOf(",");
          if (commaIdx === -1) continue;
          const meta = att.data.slice(0, commaIdx);
          const b64 = att.data.slice(commaIdx + 1);
          const mimeMatch = meta.match(/data:([^;]+)/);
          apiAttachments.push({
            mimeType: mimeMatch?.[1] || att.mimeType || "image/png",
            data: b64,
          });
        }
      }

      const docContext = buildDocumentContext(attachments);
      const userTextWithDocs = docContext ? `${trimmed}\n\n${docContext}` : trimmed;

      const history = buildChatHistory(
        priorMessages,
        userTextWithDocs,
        undefined,
        apiAttachments.length > 0 ? apiAttachments : undefined
      );

      /* ============================================================
         CHAT STREAM
         ============================================================ */
      if (intent === "chat") {
        let accumulated = "";
        let lastFlush = 0;

        const scheduleFlush = () => {
          const now = Date.now();
          if (now - lastFlush < 50) return;
          lastFlush = now;
          const snapshot = accumulated;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, text: snapshot, loading: true } : m
            )
          );
        };

        const safetyTimeout = setTimeout(() => {
          if (accumulated.trim().length === 0) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, text: CHAT_FALLBACK_TEXT, loading: false }
                  : m
              )
            );
          }
        }, 20_000);

        try {
          const lastAssistantBuilder = [...priorMessages]
            .reverse()
            .find(
              (m) =>
                m.role === "assistant" &&
                m.scope === "builder" &&
                (m as any).userLevel
            );
          const userLevel =
            lastAssistantBuilder &&
            lastAssistantBuilder.role === "assistant" &&
            lastAssistantBuilder.scope === "builder"
              ? lastAssistantBuilder.userLevel
              : null;

          const lastBuilderMsg = [...priorMessages]
            .reverse()
            .find(
              (m) =>
                m.role === "assistant" &&
                m.scope === "builder" &&
                (m as any).userFileMode
            );

          const backendMode =
            lastBuilderMsg &&
            lastBuilderMsg.role === "assistant" &&
            lastBuilderMsg.scope === "builder" &&
            lastBuilderMsg.userFileMode === "1file" &&
            lastBuilderMsg.userLevel === "pemula"
              ? "pemula-1file"
              : null;

          const lowerMsg = trimmed.toLowerCase();
          const hasCreateKeyword =
            /\b(buat|buatkan|bikin|bikinin|bikinkan|tambah|tambahkan|siapkan|tulis|tuliskan|generate|create|edit|ubah|update|revisi|perbaiki|ganti|modif|hapus|hapuskan|delete|remove|pindah|pindahkan|rename|ganti nama)\b/i.test(
              lowerMsg
            );
          const isAmbiguous =
            trimmed.length < 30 &&
            !hasCreateKeyword &&
            /^(cek|lihat|liat|mana|kok|kenapa|gimana|hah|apa|iya|oh|ok|sip|di cek|cek ulang|ada itu|ini|itu)\b/i.test(
              lowerMsg
            );

          const finalIntent = isAmbiguous ? "chat" : forceIntent;

          const contextWithIntent = contextHint
            ? `${contextHint}\n\n[USER INTENT: ${
                finalIntent === "chat"
                  ? "hanya chat — JANGAN keluarkan marker apapun"
                  : "boleh eksekusi"
              }]`
            : `[USER INTENT: ${
                finalIntent === "chat"
                  ? "hanya chat — JANGAN keluarkan marker apapun"
                  : "boleh eksekusi"
              }]`;

          const res = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              messages: history,
              context: contextWithIntent,
              mode: backendMode,
              model: DEFAULT_MODEL,
            }),
          });

          if (!res.ok || !res.body) throw new Error("chat failed");

          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
              if (!line.startsWith("data: ")) continue;
              const jsonStr = line.slice(6).trim();
              if (!jsonStr || jsonStr === "[DONE]") continue;

              try {
                const parsed = JSON.parse(jsonStr);
                const chunk =
                  parsed?.candidates?.[0]?.content?.parts?.[0]?.text || "";
                if (chunk) {
                  accumulated += chunk;
                  scheduleFlush();
                }
              } catch {}
            }
          }

          clearTimeout(safetyTimeout);

          /* Marker parsing */
          const searchMarkerRegex =
            /\[\[SEARCH:\s*(.+?)(?:\s*\|\s*limit\s*:\s*(\d+))?\s*\]\]/i;
          const buildMarkerRegex = /\[\[BUILD(?::\s*(\w+))?\s*\]\]/i;

          const isMarkerJSONValid = (text: string): boolean => {
            const markerRegexes = [
              /\[\[NOTE:\s*(\{[\s\S]*?\})\s*\]\]/g,
              /\[\[EDIT:\s*(\{[\s\S]*?\})\s*\]\]/g,
              /\[\[MKDIR:\s*(\{[\s\S]*?\})\s*\]\]/g,
              /\[\[DELETE:\s*(\{[\s\S]*?\})\s*\]\]/g,
            ];

            for (const regex of markerRegexes) {
              let match: RegExpExecArray | null;
              while ((match = regex.exec(text)) !== null) {
                try {
                  JSON.parse(match[1]);
                } catch {
                  return false;
                }
              }
            }
            return true;
          };

          const isMarkerIncomplete = (text: string): boolean => {
            const markers = ["[[NOTE:", "[[EDIT:", "[[MKDIR:", "[[DELETE:", "[[SEARCH:"];
            for (const marker of markers) {
              const idx = text.lastIndexOf(marker);
              if (idx === -1) continue;
              const tail = text.slice(idx);
              const hasCloser = tail.includes("}]]") || tail.includes("]]");
              if (!hasCloser) return true;
            }
            return false;
          };

          /* Auto-continue */
          let continuations = 0;
          const MAX_CONT = 15;

          while (isMarkerIncomplete(accumulated) && continuations < MAX_CONT) {
            continuations++;

            const continueHistory = [
              ...history,
              { role: "model" as const, text: accumulated },
              {
                role: "user" as const,
                text: "Output kamu terpotong di tengah marker. Lanjutkan PERSIS dari karakter terakhir. JANGAN ulang apapun. Langsung sambung string content-nya sampai marker ditutup dengan }]].",
              },
            ];

            try {
              const contRes = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  messages: continueHistory,
                  context: contextHint ?? null,
                  mode: backendMode,
                  model: DEFAULT_MODEL,
                }),
              });
              if (!contRes.ok || !contRes.body) break;

              const contReader = contRes.body.getReader();
              const contDecoder = new TextDecoder();
              let contBuffer = "";

              while (true) {
                const { done, value } = await contReader.read();
                if (done) break;
                contBuffer += contDecoder.decode(value, { stream: true });
                const lines = contBuffer.split("\n");
                contBuffer = lines.pop() || "";

                for (const line of lines) {
                  if (!line.startsWith("data: ")) continue;
                  const jsonStr = line.slice(6).trim();
                  if (!jsonStr || jsonStr === "[DONE]") continue;
                  try {
                    const parsed = JSON.parse(jsonStr);
                    const chunk =
                      parsed?.candidates?.[0]?.content?.parts?.[0]?.text || "";
                    if (chunk) {
                      accumulated += chunk;
                      const snapshot = accumulated;
                      setMessages((prev) =>
                        prev.map((m) =>
                          m.id === assistantId
                            ? { ...m, text: snapshot, loading: true }
                            : m
                        )
                      );
                    }
                  } catch {}
                }
              }
            } catch (err) {
              console.warn("[chat] Auto-continue error:", err);
              break;
            }
          }

          /* Incomplete marker fallback */
          if (isMarkerIncomplete(accumulated) || !isMarkerJSONValid(accumulated)) {
            const cleanedAccumulated = accumulated.replace(
              /\[\[(NOTE|EDIT|MKDIR|DELETE|SEARCH):[\s\S]*$/,
              ""
            );

            const completeNotes = parseAllNoteMarkers(cleanedAccumulated);
            const completeEdits = parseAllEditMarkers(cleanedAccumulated);
            const completeFolders = parseAllMkdirMarkers(cleanedAccumulated);
            const completeDeletes = parseAllDeleteMarkers(cleanedAccumulated);

            const hasAnyComplete =
              completeNotes.length > 0 ||
              completeEdits.length > 0 ||
              completeFolders.length > 0 ||
              completeDeletes.length > 0;

            if (hasAnyComplete) {
              const allNoteDrafts: NoteDraftPayload[] = [];

              if (completeNotes.length > 0) {
                const hasFolderInTitle = completeNotes.some((n) =>
                  n.title.includes("/")
                );
                const projectFolder = hasFolderInTitle
                  ? detectProjectFolderFromDrafts(completeNotes)
                  : null;

                const finalFiles = groupFilesIntoFolder(completeNotes, projectFolder);

                finalFiles.forEach((f) => {
                  allNoteDrafts.push({
                    mode: "create",
                    title: f.title,
                    content: f.content,
                    folder: projectFolder,
                    projectFolder,
                    status: "pending",
                  });
                });
              }

              if (completeEdits.length > 0) {
                completeEdits.forEach((e) => {
                  allNoteDrafts.push({
                    mode: "edit",
                    title: e.title,
                    content: e.content,
                    folder: null,
                    status: "pending",
                    editNoteId: e.noteId,
                  });
                });
              }

              const folderDrafts: FolderDraftPayload[] = completeFolders.map((f) => ({
                path: f.path,
                status: "pending" as const,
              }));

              const deleteDrafts: DeleteDraftPayload[] = completeDeletes.map((d) => ({
                noteId: d.noteId,
                title: d.title || "(tanpa judul)",
                status: "pending" as const,
              }));

              let cleanedText = cleanedAccumulated;
              if (completeNotes.length > 0) cleanedText = stripAllNoteMarkers(cleanedText);
              if (completeEdits.length > 0) cleanedText = stripAllEditMarkers(cleanedText);
              if (completeFolders.length > 0) cleanedText = stripAllMkdirMarkers(cleanedText);
              if (completeDeletes.length > 0) cleanedText = stripAllDeleteMarkers(cleanedText);
              cleanedText = cleanedText.trim();

              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        text: cleanedText,
                        loading: false,
                        noteDrafts: allNoteDrafts.length > 0 ? allNoteDrafts : undefined,
                        folderDrafts: folderDrafts.length > 0 ? folderDrafts : undefined,
                        deleteDrafts: deleteDrafts.length > 0 ? deleteDrafts : undefined,
                      }
                    : m
                )
              );
            } else {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        text: "Output kepotong karena terlalu panjang. Coba minta lebih spesifik — misal buat 1 file dulu: \"buat index.html untuk portfolio\".",
                        loading: false,
                      }
                    : m
                )
              );
            }

            setIsStreaming(false);
            return;
          }

          /* Parse markers */
          const noteDatas = parseAllNoteMarkers(accumulated);
          const editDatas = parseAllEditMarkers(accumulated);
          const folderDatas = parseAllMkdirMarkers(accumulated);
          const deleteDatas = parseAllDeleteMarkers(accumulated);

          if (
            noteDatas.length > 0 ||
            editDatas.length > 0 ||
            folderDatas.length > 0 ||
            deleteDatas.length > 0
          ) {
            let cleanedText = accumulated;
            if (noteDatas.length > 0) cleanedText = stripAllNoteMarkers(cleanedText);
            if (editDatas.length > 0) cleanedText = stripAllEditMarkers(cleanedText);
            if (folderDatas.length > 0) cleanedText = stripAllMkdirMarkers(cleanedText);
            if (deleteDatas.length > 0) cleanedText = stripAllDeleteMarkers(cleanedText);
            cleanedText = cleanedText.trim();

            const allNoteDrafts: NoteDraftPayload[] = [];

            if (noteDatas.length > 0) {
              const hasFolderInTitle = noteDatas.some((n) => n.title.includes("/"));
              const projectFolder = hasFolderInTitle
                ? detectProjectFolderFromDrafts(noteDatas)
                : null;

              const finalFiles = groupFilesIntoFolder(noteDatas, projectFolder);

              finalFiles.forEach((f) => {
                allNoteDrafts.push({
                  mode: "create",
                  title: f.title,
                  content: f.content,
                  folder: projectFolder,
                  projectFolder,
                  status: "pending",
                });
              });
            }

            if (editDatas.length > 0) {
              editDatas.forEach((e) => {
                allNoteDrafts.push({
                  mode: "edit",
                  title: e.title,
                  content: e.content,
                  folder: null,
                  status: "pending",
                  editNoteId: e.noteId,
                });
              });
            }

            const folderDrafts: FolderDraftPayload[] = folderDatas.map((f) => ({
              path: f.path,
              status: "pending" as const,
            }));

            const deleteDrafts: DeleteDraftPayload[] = deleteDatas.map((d) => ({
              noteId: d.noteId,
              title: d.title || "(tanpa judul)",
              status: "pending" as const,
            }));

            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      text: cleanedText,
                      loading: false,
                      noteDrafts: allNoteDrafts.length > 0 ? allNoteDrafts : undefined,
                      folderDrafts: folderDrafts.length > 0 ? folderDrafts : undefined,
                      deleteDrafts: deleteDrafts.length > 0 ? deleteDrafts : undefined,
                    }
                  : m
              )
            );
          } else {
            const searchMatch = accumulated.match(searchMarkerRegex);
            const buildMatch = accumulated.match(buildMarkerRegex);

            if (searchMatch) {
              const searchQuery = searchMatch[1].trim();
              const limit = searchMatch[2] ? parseInt(searchMatch[2], 10) : null;
              const cleanedText = accumulated.replace(searchMarkerRegex, "").trim();

              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, text: cleanedText, loading: false } : m
                )
              );

              setIsStreaming(false);

              if (searchQuery && !isLoopingSearch(searchQuery)) {
                setTimeout(() => {
                  submitQuery(searchQuery, "jurnal", limit, "search");
                }, 300);
              }
            } else if (buildMatch) {
              const fw = buildMatch[1] || null;
              const cleanedText = accumulated.replace(buildMarkerRegex, "").trim();

              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, text: cleanedText, loading: false } : m
                )
              );

              setIsStreaming(false);

              setTimeout(() => {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? ((fw
                          ? {
                              id: assistantId,
                              role: "assistant",
                              scope: "builder",
                              step: "name",
                              framework: fw,
                              logs: [],
                            }
                          : {
                              id: assistantId,
                              role: "assistant",
                              scope: "builder",
                              step: "framework",
                              logs: [],
                            }) as ChatMessage)
                      : m
                  )
                );
              }, 800);
            } else if (accumulated.trim().length === 0) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, text: CHAT_FALLBACK_TEXT, loading: false }
                    : m
                )
              );
            } else {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, text: accumulated, loading: false } : m
                )
              );
            }
          }
        } catch (err) {
          console.warn("[chat] error:", err);
          clearTimeout(safetyTimeout);
          const finalText =
            accumulated.length > 0
              ? accumulated + "\n\n_⚠️ Koneksi terputus._"
              : CHAT_FALLBACK_TEXT;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, text: finalText, loading: false } : m
            )
          );
        }

        setIsStreaming(false);
        return;
      }

      /* ============================================================
         SEARCH — JURNAL / ORANG
         ============================================================ */
      if (searchScope === "jurnal") {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? ({
                  id: assistantId,
                  role: "assistant",
                  scope: "jurnal",
                  query: trimmed,
                  journals: [],
                  loading: true,
                  error: "",
                  limit: initialLimit ?? null,
                } as ChatMessage)
              : m
          )
        );

        try {
          const res = await searchJournals(trimmed, "crossref", 30);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, journals: res.items, loading: false } : m
            )
          );
        } catch (err: any) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    loading: false,
                    error: err.message || "Gagal memuat data",
                  }
                : m
            )
          );
        }
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? ({
                  id: assistantId,
                  role: "assistant",
                  scope: "orang",
                  query: trimmed,
                  users: [],
                  loading: true,
                  error: "",
                } as ChatMessage)
              : m
          )
        );

        try {
          let qb = supabase
            .from("profiles")
            .select(
              "id, full_name, avatar_url, cover_url, bio, institution, city, country"
            )
            .order("full_name", { ascending: true })
            .limit(80);

          qb = qb.or(
            `full_name.ilike.%${trimmed}%,institution.ilike.%${trimmed}%,bio.ilike.%${trimmed}%,city.ilike.%${trimmed}%,country.ilike.%${trimmed}%`
          );

          const { data, error } = await qb;
          if (error) throw error;

          const filtered = (data ?? []).filter((u) => u.id !== me?.id);

          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, users: filtered as UserResult[], loading: false }
                : m
            )
          );
        } catch (err: any) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    loading: false,
                    error: err.message || "Gagal memuat user",
                  }
                : m
            )
          );
        }
      }

      setIsStreaming(false);
    },
    [me, supabase, isStreaming]
  );

  useEffect(() => {
    submitQueryRef.current = submitQuery;
  }, [submitQuery]);

  const summarizeJournal = useCallback(
  async (journalInput: ApiJournal) => {
    if (!me) {
      const current = getGuestCount();
      if (current >= GUEST_CHAT_LIMIT) {
        setShowLoginPrompt(true);
        return;
      }
      setGuestCount(incrementGuestCount());
    }

    let journal = { ...journalInput };
    if (!journal.url && journal.doi) {
      journal.url = `https://doi.org/${journal.doi}`;
    }

    /* ⚡ Deteksi bahasa user dari 3 pesan terakhir */
    const recentUserText = messagesRef.current
      .filter((m) => m.role === "user")
      .slice(-3)
      .map((m) => (m.role === "user" ? m.text : ""))
      .join(" ");

    const detectedLang = detectLanguage(recentUserText);
    const targetLang =
      detectedLang === "id"
        ? "Indonesian (Bahasa Indonesia)"
        : detectedLang === "en"
        ? "English"
        : null;

    const assistantId = uid();

    const userMsg: ChatMessage = {
      id: uid(),
      role: "user",
      text: `Summarize: ${journal.title}`,
      scope: "jurnal",
    };

    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: "assistant",
      scope: "summary",
      journal,
      summary: "",
      loading: true,
      error: "",
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);

    try {
      await new Promise((r) => setTimeout(r, 300));

      let cleanAbstract =
        journal.abstract?.replace(/<[^>]+>/g, "").trim() || "";

      /* ⚡ Translate kalau bahasa beda & abstrak cukup panjang */
      if (cleanAbstract.length > 100 && targetLang) {
        // Hint ke user
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId &&
            m.role === "assistant" &&
            m.scope === "summary"
              ? { ...m, summary: "Menerjemahkan abstrak..." }
              : m
          )
        );

        try {
          const res = await fetch("/api/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              text: cleanAbstract,
              targetLang,
            }),
          });

          if (res.ok) {
            const data = await res.json();
            if (data.text && data.text.length > 20) {
              cleanAbstract = data.text;
            }
          }
        } catch (err) {
          console.warn("[summarize] translate failed, using original:", err);
        }
      }

      const summary =
        cleanAbstract.length > 0
          ? cleanAbstract
          : `Jurnal "${journal.title}" oleh ${
              journal.authors.slice(0, 3).join(", ") || "Anonim"
            } (${journal.year ?? "tahun tidak diketahui"}). ` +
            `Diterbitkan oleh ${
              journal.publisher || journal.source
            }. ${
              journal.citations > 0
                ? `Telah dikutip ${journal.citations} kali.`
                : "Belum ada kutipan."
            }`;

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId &&
          m.role === "assistant" &&
          m.scope === "summary"
            ? { ...m, summary, loading: false }
            : m
        )
      );
    } catch (err: any) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId &&
          m.role === "assistant" &&
          m.scope === "summary"
            ? { ...m, loading: false, error: "Gagal membuat ringkasan" }
            : m
        )
      );
    }
  },
  [me]
);

  /* ============================================================
     NEW CHAT
     ============================================================ */
  const handleNewChat = useCallback(() => {
    const newSession = createNewSession();

    setSessions((prev) => {
      const updated = [newSession, ...prev];
      saveSessions(updated);
      return updated;
    });

    setCurrentSessionIdState(newSession.id);
    setCurrentSessionId(newSession.id);

    setMessages([]);
    setSummaryDoneMap({});

    if (builderLogListenerRef.current) {
      builderLogListenerRef.current();
      builderLogListenerRef.current = null;
    }

    try {
      localStorage.removeItem("intent_cache_v1");
    } catch {}

    setTimeout(() => inputRef.current?.focus(), 100);
  }, []);

  /* ============================================================
     SAVE / CREATE / DELETE DRAFTS
     ============================================================ */
  const handleSaveNoteDraft = useCallback(
    async (
      msgId: string,
      title: string,
      content: string,
      folder: string | null
    ) => {
      const msg = messagesRef.current.find((m) => m.id === msgId);
      const drafts =
        msg && msg.role === "assistant" && msg.scope === "chat"
          ? msg.noteDrafts
          : null;
      if (!drafts) return;

      const draft = drafts.find((d) => d.title === title);
      if (!draft) return;

      const patchDraft = (patch: Partial<(typeof drafts)[number]>) =>
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msgId &&
            m.role === "assistant" &&
            m.scope === "chat" &&
            m.noteDrafts
              ? {
                  ...m,
                  noteDrafts: m.noteDrafts.map((d) =>
                    d.title === title ? { ...d, ...patch } : d
                  ),
                }
              : m
          )
        );

      patchDraft({ status: "creating" });

      try {
        invalidateNotesCache();
        const effectiveFolder = draft.folder ?? draft.projectFolder ?? folder;

        const noteId = await saveDraft(
          {
            mode: draft.mode,
            title,
            content,
            editNoteId: draft.editNoteId,
          },
          effectiveFolder
        );

        invalidateNotesCache();
        try {
          sessionStorage.removeItem("notebook_page_cache_v2");
          sessionStorage.removeItem("notebook_last_fetch_v1");
        } catch {}

        patchDraft({
          status: "created",
          folder: effectiveFolder,
          createdNoteId: noteId,
        });
      } catch (err: any) {
        console.error("[note-draft] error:", err);
        patchDraft({
          status: "error",
          errorText: err?.message || "Gagal menyimpan",
        });
      }
    },
    []
  );

  const handleSaveAllDrafts = useCallback(async (msgId: string) => {
    const msg = messagesRef.current.find((m) => m.id === msgId);
    const drafts =
      msg && msg.role === "assistant" && msg.scope === "chat"
        ? msg.noteDrafts
        : null;
    if (!drafts || drafts.length === 0) return;

    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId &&
        m.role === "assistant" &&
        m.scope === "chat" &&
        m.noteDrafts
          ? {
              ...m,
              noteDrafts: m.noteDrafts.map((d) => ({
                ...d,
                status: "creating" as const,
              })),
            }
          : m
      )
    );

    invalidateNotesCache();

    const results: {
      id: string | undefined;
      ok: boolean;
      folder: string | null;
      error?: string;
    }[] = [];

    for (const draft of drafts) {
      const folder = draft.folder ?? draft.projectFolder ?? null;
      try {
        const id = await saveDraft(draft, folder);
        invalidateNotesCache();
        results.push({ id, ok: true, folder });
      } catch (err: any) {
        results.push({
          id: undefined,
          ok: false,
          folder,
          error: err?.message || "Gagal",
        });
      }
    }

    try {
      sessionStorage.removeItem("notebook_page_cache_v2");
      sessionStorage.removeItem("notebook_last_fetch_v1");
    } catch {}

    setMessages((prev) =>
      prev.map((m) => {
        if (
          m.id !== msgId ||
          m.role !== "assistant" ||
          m.scope !== "chat" ||
          !m.noteDrafts
        ) {
          return m;
        }
        return {
          ...m,
          noteDrafts: m.noteDrafts.map((d, i) => ({
            ...d,
            status: results[i].ok ? ("created" as const) : ("error" as const),
            createdNoteId: results[i].id,
            folder: results[i].folder,
            errorText: results[i].ok ? undefined : results[i].error,
          })),
        };
      })
    );
  }, []);

  const handleCreateFolder = useCallback(async (msgId: string, path: string) => {
    const patchDraft = (patch: Partial<FolderDraftPayload>) =>
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId &&
          m.role === "assistant" &&
          m.scope === "chat" &&
          m.folderDrafts
            ? {
                ...m,
                folderDrafts: m.folderDrafts.map((d) =>
                  d.path === path ? { ...d, ...patch } : d
                ),
              }
            : m
        )
      );

    patchDraft({ status: "creating" });

    try {
      const { createFolder, findFolderByName } = await import("@/lib/notebook");
      const trimmed = path.trim();

      if (!trimmed) throw new Error("Path kosong");

      const parts = trimmed.split("/").filter(Boolean);
      let parentId: string | null = null;

      for (const part of parts) {
        const existing = await findFolderByName(part, parentId);
        if (existing) {
          parentId = existing.id;
        } else {
          const created = await createFolder(part, "blue", parentId);
          parentId = created.id;
        }
      }

      setUserFolders((prev) => {
        const next = new Set(prev);
        for (let i = 1; i <= parts.length; i++) {
          next.add(parts.slice(0, i).join("/"));
        }
        return Array.from(next).sort();
      });

      try {
        sessionStorage.removeItem("notebook_page_cache_v2");
        sessionStorage.removeItem("notebook_last_fetch_v1");
      } catch {}

      patchDraft({ status: "created" });
    } catch (err: any) {
      console.error("[folder-draft] error:", err);
      patchDraft({
        status: "error",
        errorText: err?.message || "Gagal membuat folder",
      });
    }
  }, []);

  const handleDeleteNoteDraft = useCallback(
    async (msgId: string, noteId: string, title: string) => {
      const patchDraft = (patch: Partial<DeleteDraftPayload>) =>
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msgId &&
            m.role === "assistant" &&
            m.scope === "chat" &&
            m.deleteDrafts
              ? {
                  ...m,
                  deleteDrafts: m.deleteDrafts.map((d) =>
                    d.noteId === noteId ? { ...d, ...patch } : d
                  ),
                }
              : m
          )
        );

      patchDraft({ status: "deleting" });

      try {
        await trashNote(noteId);

        invalidateNotesCache();
        try {
          sessionStorage.removeItem("notebook_page_cache_v2");
          sessionStorage.removeItem("notebook_last_fetch_v1");
        } catch {}

        patchDraft({ status: "deleted" });
      } catch (err: any) {
        console.error("[delete-draft] error:", err);
        patchDraft({
          status: "error",
          errorText: err?.message || "Gagal menghapus",
        });
      }
    },
    []
  );

  /* Auto-process pending drafts */
  useEffect(() => {
    messages.forEach((m) => {
      if (m.role !== "assistant" || m.scope !== "chat") return;

      if (m.noteDrafts) {
        m.noteDrafts.forEach((d, i) => {
          if (d.status !== "pending") return;
          const key = `${m.id}-note-${i}-${d.title}`;
          if (processedDraftsRef.current.has(key)) return;
          processedDraftsRef.current.add(key);

          handleSaveNoteDraft(
            m.id,
            d.title,
            d.content,
            d.folder ?? d.projectFolder ?? null
          );
        });
      }

      if (m.folderDrafts) {
        m.folderDrafts.forEach((d, i) => {
          if (d.status !== "pending") return;
          const key = `${m.id}-folder-${i}-${d.path}`;
          if (processedDraftsRef.current.has(key)) return;
          processedDraftsRef.current.add(key);

          handleCreateFolder(m.id, d.path);
        });
      }

      if (m.deleteDrafts) {
        m.deleteDrafts.forEach((d, i) => {
          if (d.status !== "pending") return;
          const key = `${m.id}-delete-${i}-${d.noteId}`;
          if (processedDraftsRef.current.has(key)) return;
          processedDraftsRef.current.add(key);

          handleDeleteNoteDraft(m.id, d.noteId, d.title);
        });
      }
    });
  }, [messages, handleSaveNoteDraft, handleCreateFolder, handleDeleteNoteDraft]);

  /* ============================================================
     SESSION HANDLERS
     ============================================================ */
  const handleSelectSession = useCallback(
    (id: string) => {
      const found = sessions.find((s) => s.id === id);
      if (!found) return;

      setMessages(found.messages);
      setCurrentSessionIdState(id);
      setCurrentSessionId(id);
      setSummaryDoneMap({});

      if (builderLogListenerRef.current) {
        builderLogListenerRef.current();
        builderLogListenerRef.current = null;
      }
    },
    [sessions]
  );

  const handleDeleteSession = useCallback(
    (id: string) => {
      setSessions((prev) => {
        const updated = prev.filter((s) => s.id !== id);
        saveSessions(updated);

        if (id === currentSessionId) {
          if (updated.length > 0) {
            const latest = [...updated].sort(
              (a, b) => b.updatedAt - a.updatedAt
            )[0];
            setMessages(latest.messages);
            setCurrentSessionIdState(latest.id);
            setCurrentSessionId(latest.id);
          } else {
            const newSession = createNewSession();
            saveSessions([newSession]);
            setSessions([newSession]);
            setCurrentSessionIdState(newSession.id);
            setCurrentSessionId(newSession.id);
            setMessages([]);
          }
        }

        return updated;
      });
    },
    [currentSessionId]
  );

  /* ============================================================
     MISC HANDLERS
     ============================================================ */
  const toggleSave = useCallback((journal: ApiJournal) => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      let isSaving = false;
      if (next.has(journal.id)) next.delete(journal.id);
      else {
        next.add(journal.id);
        isSaving = true;
      }
      try {
        localStorage.setItem("saved_refs", JSON.stringify([...next]));
        if (isSaving) {
          const detailsRaw = localStorage.getItem("saved_refs_details");
          const details = detailsRaw ? JSON.parse(detailsRaw) : {};
          details[journal.id] = journal;
          localStorage.setItem("saved_refs_details", JSON.stringify(details));
        }
      } catch {}
      return next;
    });
  }, []);

  const handleConnect = useCallback(
    async (user: UserResult) => {
      try {
        await sendConnectionRequest(user.id);
        await loadConnections();
      } catch (err: any) {
        alert("Gagal menghubungkan: " + (err?.message || "Unknown"));
      }
    },
    [loadConnections]
  );

  const handleCancel = useCallback(
    async (user: UserResult) => {
      try {
        await cancelConnectionRequest(user.id);
        await loadConnections();
      } catch (err: any) {
        alert("Gagal membatalkan: " + (err?.message || "Unknown"));
      }
    },
    [loadConnections]
  );

  const handleSetSummaryDone = useCallback((id: string) => {
    setSummaryDoneMap((prev) => ({ ...prev, [id]: true }));
  }, []);

  const handleRetrySearch = useCallback(
    (q: string, s: "jurnal" | "orang") => {
      submitQuery(q, s);
    },
    [submitQuery]
  );

  const handleScopeChange = useCallback((s: SearchScope) => {
    setScope(s);
  }, []);

  const handleComposerSubmit = useCallback(
    (text: string, attachments?: Attachment[]) => {
      submitQuery(text, scope, null, null, attachments);
    },
    [scope, submitQuery]
  );

  /* ============================================================
     RENDER
     ============================================================ */
  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-transparent">
      <div className="relative z-10 flex h-full min-h-0 flex-col overflow-hidden">


        {/* ============================================================
            SCROLL AREA — chat messages
            ============================================================ */}
        <div
          ref={scrollRef}
          className="scroll-area min-h-0 flex-1 overflow-y-auto overscroll-contain pt-16"
        >
          {/* EMPTY STATE */}
          {isEmpty && (
            <div className="mx-auto flex h-full w-full max-w-2xl flex-col justify-end px-5 pb-24 pt-6 sm:px-6 sm:pb-32 sm:pt-10">
              <div className="mb-5 text-center sm:mb-6">
                <h1 className="text-[24px] font-semibold leading-tight tracking-tight text-white drop-shadow-md sm:text-3xl">
                  What can I help you with?
                </h1>
                <p className="mt-1.5 text-[12px] text-gray-300 drop-shadow-sm sm:text-sm">
                  Cari jurnal, temukan peneliti, atau minta buatkan website.
                </p>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-1.5 sm:mt-12 sm:gap-3">
                <SuggestionCard
                  title="Smart Search"
                  desc="Find the most relevant journals using AI."
                  onClick={() => submitQuery("artificial intelligence", "jurnal")}
                />
                <SuggestionCard
                  title="Analytics"
                  desc="Explore trending research topics this month."
                  onClick={() => submitQuery("data analytics", "jurnal")}
                />
                <SuggestionCard
                  title="Networking"
                  desc="Discover researchers in your field."
                  onClick={() => submitQuery("researcher", "orang")}
                />
              </div>
            </div>
          )}

          {/* MESSAGES */}
          {!isEmpty && (
            <div className="mx-auto w-full max-w-3xl px-4 py-5 sm:px-6 sm:py-6">
              {messages.map((msg) => (
                <MessageRenderer
                  key={msg.id}
                  msg={msg}
                  savedIds={savedIds}
                  connectionsSet={connectionsSet}
                  pendingSet={pendingSet}
                  summaryDoneMap={summaryDoneMap}
                  onToggleSave={toggleSave}
                  onSummarize={summarizeJournal}
                  onRetrySearch={handleRetrySearch}
                  onOpenUser={setSelectedUser}
                  onSetSummaryDone={handleSetSummaryDone}
                  builderProjectName={builderProjectName}
                  setBuilderProjectName={setBuilderProjectName}
                  onPickFramework={handlePickFramework}
                  onClarifyAnswer={handleClarifyAnswer}
                  onPickLevel={handlePickLevel}
                  onSubmitProjectName={handleSubmitProjectName}
                  onPickFolder={handlePickFolder}
                  onPickSplit={handlePickSplit}
                  onSaveNoteDraft={handleSaveNoteDraft}
                  onSaveAllDrafts={handleSaveAllDrafts}
                  onCreateFolderDraft={handleCreateFolder}
                  onDeleteNoteDraft={handleDeleteNoteDraft}
                  userFolders={userFolders}
                />
              ))}
            </div>
          )}
        </div>

        {/* ============================================================
            COMPOSER — fixed di bawah
            ============================================================ */}
        <div className="relative z-30 shrink-0">
          <Composer
            scope={scope}
            onScopeChange={handleScopeChange}
            onSubmit={handleComposerSubmit}
            inputRef={inputRef}
            disabled={isStreaming}
          />
        </div>
      </div>

      {/* Modals & Panels */}
      <LoginPrompt
        show={showLoginPrompt}
        onClose={() => setShowLoginPrompt(false)}
      />

      <HistoryPanel
        open={showHistory}
        onClose={() => setShowHistory(false)}
        sessions={sessions.map((s) => ({
          id: s.id,
          title: s.title,
          createdAt: s.createdAt,
          updatedAt: s.updatedAt,
        }))}
        currentId={currentSessionId}
        onSelect={handleSelectSession}
        onDelete={handleDeleteSession}
        onNew={handleNewChat}
      />

      {selectedUser && (
        <ProfileModal
          user={selectedUser}
          isConnected={connectionsSet.has(selectedUser.id)}
          isPending={pendingSet.has(selectedUser.id)}
          onClose={() => setSelectedUser(null)}
          onConnect={() => handleConnect(selectedUser)}
          onCancel={() => handleCancel(selectedUser)}
        />
      )}
    </div>
  );
}