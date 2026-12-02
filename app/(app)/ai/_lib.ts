/* ============================================================
   TYPES
   ============================================================ */
export type SearchScope = "jurnal" | "orang";

export type UserResult = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  bio: string | null;
  institution: string | null;
  city: string | null;
  country: string | null;
};

export type BuilderLevel = "pemula" | "general" | "advanced";
export type BuilderFileMode = "1file" | "multi";

export type BuilderMessage = {
  id: string;
  role: "assistant";
  scope: "builder";
  step:
    | "clarify"
    | "level"
    | "split"
    | "framework"
    | "name"
    | "folder"
    | "generating"
    | "done"
    | "error";
  question?: string;
  options?: string[];
  userClarification?: string;
  userLevel?: BuilderLevel;
  userFileMode?: BuilderFileMode;
  framework?: string;
  projectName?: string;
  folder?: string;
  logs: string[];
  projectPath?: string;
  importSummary?: { success: number; failed: number };
  errorText?: string;
};

export type ApiJournal = {
  id: string;
  title: string;
  authors: string[];
  year: number | null;
  citations: number;
  source: string;
  publisher?: string;
  abstract?: string;
  doi?: string;
  url?: string;
  pdf_url?: string;
};

export type NoteDraftPayload = {
  mode: "create" | "edit";
  title: string;
  content: string;
  folder: string | null;
  status: "pending" | "creating" | "created" | "error";
  createdNoteId?: string;
  editNoteId?: string;
  originalContent?: string;
  errorText?: string;
  projectFolder?: string | null;
};

export type FolderDraftPayload = {
  path: string;
  status: "pending" | "creating" | "created" | "error";
  errorText?: string;
};

export type DeleteDraftPayload = {
  noteId: string;
  title: string;
  status: "pending" | "deleting" | "deleted" | "error";
  errorText?: string;
};

export type Attachment = {
  id: string;
  kind: "image" | "document";
  name: string;
  mimeType: string;
  data: string;
  size: number;
  extractedText?: string;   /* untuk PDF/DOCX/XLSX */
extractedTruncated?: boolean;
};

export type ChatMessage =
  | {
      id: string;
      role: "user";
      text: string;
      scope: SearchScope;
      attachments?: Attachment[];
    }
  | {
      id: string;
      role: "assistant";
      scope: "jurnal";
      query: string;
      journals: ApiJournal[];
      loading: boolean;
      error: string;
      limit?: number | null;
    }
  | {
      id: string;
      role: "assistant";
      scope: "orang";
      query: string;
      users: UserResult[];
      loading: boolean;
      error: string;
    }
  | {
      id: string;
      role: "assistant";
      scope: "summary";
      journal: ApiJournal;
      summary: string;
      loading: boolean;
      error: string;
    }
  | {
      id: string;
      role: "assistant";
      scope: "chat";
      text: string;
      loading: boolean;
      noteDrafts?: NoteDraftPayload[];
      folderDrafts?: FolderDraftPayload[];
      deleteDrafts?: DeleteDraftPayload[];
    }
  | BuilderMessage;

export type AIClassification = {
  intent: "builder" | "search" | "chat";
  confidence: number;
  framework: string | null;
};

/* ============================================================
   CONSTANTS
   ============================================================ */
export const PAGE_SIZE = 6;
export const GUEST_CHAT_LIMIT = 3;
export const GUEST_STORAGE_KEY = "guest_chat_count";
export const INTENT_CACHE_KEY = "intent_cache_v1";
export const CHAT_MIN_INTERVAL_MS = 1500;

export const CHAT_FALLBACK_TEXT =
  "Maaf, lagi ada gangguan. Coba kirim ulang ya 🙏";

export const BUILDER_FRAMEWORKS = [
  { id: "nextjs", label: "Next.js", desc: "React + SSR", tag: "Popular" },
  { id: "vite-react", label: "Vite + React", desc: "Fast SPA", tag: "" },
  { id: "vite-vue", label: "Vite + Vue", desc: "Vue 3 + TS", tag: "" },
  { id: "vite-svelte", label: "Svelte", desc: "Vite + Svelte", tag: "" },
  { id: "astro", label: "Astro", desc: "Content-first", tag: "" },
  { id: "nuxt", label: "Nuxt", desc: "Vue meta", tag: "" },
  { id: "remix", label: "Remix", desc: "React fullstack", tag: "" },
  { id: "expo", label: "Expo", desc: "React Native", tag: "Mobile" },
];

/* ============================================================
   INTENT DETECTION — no-op (AI classifier handles it)
   ============================================================ */
export function detectBuilderIntent(_text: string): boolean {
  return false;
}

export function wantsAdvice(_text: string): boolean {
  return false;
}

export function hasSubstantiveTopic(_text: string): boolean {
  return true;
}

export function isExplainRequest(_text: string): boolean {
  return false;
}

export function isAdviceAboutTech(_text: string): boolean {
  return false;
}

/* ============================================================
   DETECT ACTIVE BUILDER FLOW
   ============================================================ */
export function detectActiveFlow(messages: ChatMessage[]): {
  active: boolean;
  type: "builder" | "none";
  detail: string;
} {
  const lastAssistant = [...messages]
    .reverse()
    .find((m) => m.role === "assistant");

  if (!lastAssistant || lastAssistant.scope !== "builder") {
    return { active: false, type: "none", detail: "" };
  }

  const fw =
    BUILDER_FRAMEWORKS.find((f) => f.id === lastAssistant.framework)?.label ||
    lastAssistant.framework ||
    "-";

  switch (lastAssistant.step) {
    case "clarify":
      return {
        active: true,
        type: "builder",
        detail: `User sedang di flow BUILDER. Step: KLARIFIKASI TIPE WEBSITE. AI baru tanya "${lastAssistant.question || "website apa?"}". Menunggu user jawab tipe. Kalau user jawab, lanjut ke KLARIFIKASI LEVEL.`,
      };
    case "level":
      return {
        active: true,
        type: "builder",
        detail: `User sedang di flow BUILDER. Tipe website: "${lastAssistant.userClarification || "-"}". Step: KLARIFIKASI LEVEL. Menunggu user pilih pemula / general / advanced.`,
      };
    case "split":
      return {
        active: true,
        type: "builder",
        detail: `User sedang di flow BUILDER. Level: pemula. Tipe: "${lastAssistant.userClarification || "-"}". Step: PILIH STRUKTUR FILE. Menunggu user pilih 1 file HTML atau multi-file.`,
      };
    case "framework":
      return {
        active: true,
        type: "builder",
        detail: `User sedang di flow BUILDER. Level sudah: ${lastAssistant.userLevel || "-"}. Step: PILIH FRAMEWORK. Menunggu user pilih framework.`,
      };
    case "name":
      return {
        active: true,
        type: "builder",
        detail: `User sedang di flow BUILDER. Framework: ${fw}, tipe: "${lastAssistant.userClarification || "-"}". Step: NAMA PROJECT. Menunggu user kasih nama project.`,
      };
    case "folder":
      return {
        active: true,
        type: "builder",
        detail: `User sedang di flow BUILDER. Framework: ${fw}, project: "${lastAssistant.projectName}". Step: PILIH FOLDER. Menunggu user pilih folder target (Electron).`,
      };
    case "generating":
      return {
        active: true,
        type: "builder",
        detail: `User sedang di flow BUILDER. Sedang generate "${lastAssistant.projectName}" dengan ${fw}.`,
      };
    case "done":
      return {
        active: true,
        type: "builder",
        detail: `User baru selesai BUILDER. Project "${lastAssistant.projectName}" dengan ${fw} berhasil dibuat.`,
      };
    case "error":
      return {
        active: true,
        type: "builder",
        detail: `User di flow BUILDER tapi gagal: "${lastAssistant.errorText}". Project: "${lastAssistant.projectName}".`,
      };
    default:
      return { active: false, type: "none", detail: "" };
  }
}

/* ============================================================
   AI INTENT CLASSIFIER
   ============================================================ */
const intentCache = new Map<string, AIClassification>();
let aiDisabledUntil = 0;
const AI_COOLDOWN_MS = 60_000;
let lastAICall = 0;
const AI_MIN_INTERVAL_MS = 2000;

const AI_FALLBACK: AIClassification = {
  intent: "chat",
  confidence: 0,
  framework: null,
};

function normalizeCacheKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function classifyIntentAI(
  text: string
): Promise<AIClassification> {
  const key = normalizeCacheKey(text);

  if (intentCache.has(key)) return intentCache.get(key)!;

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(`${INTENT_CACHE_KEY}:${key}`);
      if (raw) {
        const parsed = JSON.parse(raw) as AIClassification;
        intentCache.set(key, parsed);
        return parsed;
      }
    } catch {}
  }

  if (Date.now() < aiDisabledUntil) return AI_FALLBACK;

  const elapsed = Date.now() - lastAICall;
  if (elapsed < AI_MIN_INTERVAL_MS) {
    await new Promise((r) => setTimeout(r, AI_MIN_INTERVAL_MS - elapsed));
  }
  lastAICall = Date.now();

  try {
    const res = await fetch("/api/classify-intent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });

    if (!res.ok) throw new Error("API failed");

    const data = await res.json();
    const result: AIClassification = {
      intent: data.intent || "chat",
      confidence: data.confidence || 0,
      framework: data.framework || null,
    };

    if (!result.confidence || result.confidence === 0) {
      aiDisabledUntil = Date.now() + AI_COOLDOWN_MS;
      console.warn("[classifyIntentAI] Fallback → AI disabled 60s");
      return result;
    }

    intentCache.set(key, result);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(
          `${INTENT_CACHE_KEY}:${key}`,
          JSON.stringify(result)
        );
      } catch {}
    }

    return result;
  } catch (err) {
    console.warn("[classifyIntentAI] error:", err);
    aiDisabledUntil = Date.now() + AI_COOLDOWN_MS;
    return AI_FALLBACK;
  }
}

/* ============================================================
   BUILDER CLARIFICATION HELPER
   ============================================================ */
export function needsBuilderClarification(_text: string): boolean {
  return true;
}

/* ============================================================
   GUEST HELPERS
   ============================================================ */
export function getGuestCount(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    return raw ? parseInt(raw, 10) || 0 : 0;
  } catch {
    return 0;
  }
}

export function incrementGuestCount(): number {
  const next = getGuestCount() + 1;
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, String(next));
  } catch {}
  return next;
}

/* ============================================================
   MISC
   ============================================================ */
export function sortByTab(items: ApiJournal[]): ApiJournal[] {
  return [...items];
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

/* ============================================================
   LOOP GUARD
   ============================================================ */
let lastSearchTrigger: { query: string; at: number } | null = null;
const SEARCH_LOOP_WINDOW_MS = 10_000;

export function isLoopingSearch(query: string): boolean {
  const now = Date.now();
  const key = query.trim().toLowerCase();

  if (
    lastSearchTrigger &&
    lastSearchTrigger.query === key &&
    now - lastSearchTrigger.at < SEARCH_LOOP_WINDOW_MS
  ) {
    console.warn("[loop-guard] blocked duplicate search:", query);
    return true;
  }

  lastSearchTrigger = { query: key, at: now };
  return false;
}

/* ============================================================
   NOTE MARKERS
   ============================================================ */
export function parseAllNoteMarkers(
  text: string
): { title: string; content: string }[] {
  const regex = /\[\[NOTE:\s*(\{[\s\S]*?\})\s*\]\]/g;
  const results: { title: string; content: string }[] = [];
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    try {
      const parsed = JSON.parse(match[1]);
      if (
        typeof parsed.title === "string" &&
        typeof parsed.content === "string" &&
        parsed.title.trim().length > 0 &&
        parsed.content.trim().length > 0
      ) {
        results.push({
          title: parsed.title.trim(),
          content: parsed.content,
        });
      }
    } catch (err) {
      console.warn("[parseAllNoteMarkers] JSON parse failed:", err);
    }
  }
  return results;
}

export function parseNoteMarker(
  text: string
): { title: string; content: string } | null {
  const all = parseAllNoteMarkers(text);
  return all.length > 0 ? all[0] : null;
}

export function stripAllNoteMarkers(text: string): string {
  return text.replace(/\[\[NOTE:\s*\{[\s\S]*?\}\s*\]\]/g, "").trim();
}

export function stripNoteMarker(text: string): string {
  return text.replace(/\[\[NOTE:\s*\{[\s\S]*?\}\s*\]\]/, "").trim();
}

/* ============================================================
   EDIT MARKERS
   ============================================================ */
export function parseEditMarker(
  text: string
): { noteId: string; title: string; content: string } | null {
  const regex = /\[\[EDIT:\s*(\{[\s\S]*?\})\s*\]\]/;
  const match = text.match(regex);
  if (!match) return null;

  try {
    const parsed = JSON.parse(match[1]);
    if (
      typeof parsed.noteId === "string" &&
      typeof parsed.title === "string" &&
      typeof parsed.content === "string"
    ) {
      return {
        noteId: parsed.noteId,
        title: parsed.title.trim(),
        content: parsed.content,
      };
    }
  } catch (err) {
    console.warn("[parseEditMarker] JSON parse failed:", err);
  }
  return null;
}

export function parseAllEditMarkers(
  text: string
): { noteId: string; title: string; content: string }[] {
  const regex = /\[\[EDIT:\s*(\{[\s\S]*?\})\s*\]\]/g;
  const results: { noteId: string; title: string; content: string }[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    try {
      const parsed = JSON.parse(match[1]);
      if (
        typeof parsed.noteId === "string" &&
        typeof parsed.title === "string" &&
        typeof parsed.content === "string"
      ) {
        results.push({
          noteId: parsed.noteId,
          title: parsed.title.trim(),
          content: parsed.content,
        });
      }
    } catch (err) {
      console.warn("[parseAllEditMarkers] failed:", err);
    }
  }
  return results;
}

export function stripEditMarker(text: string): string {
  return text.replace(/\[\[EDIT:\s*\{[\s\S]*?\}\s*\]\]/, "").trim();
}

export function stripAllEditMarkers(text: string): string {
  return text.replace(/\[\[EDIT:\s*\{[\s\S]*?\}\s*\]\]/g, "").trim();
}

/* ============================================================
   MKDIR MARKERS
   ============================================================ */
export function parseAllMkdirMarkers(text: string): { path: string }[] {
  const regex = /\[\[MKDIR:\s*(\{[\s\S]*?\})\s*\]\]/g;
  const results: { path: string }[] = [];
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    try {
      const parsed = JSON.parse(match[1]);
      if (typeof parsed.path === "string" && parsed.path.trim().length > 0) {
        results.push({ path: parsed.path.trim() });
      }
    } catch (err) {
      console.warn("[parseAllMkdirMarkers] failed:", err);
    }
  }
  return results;
}

export function stripAllMkdirMarkers(text: string): string {
  return text.replace(/\[\[MKDIR:\s*\{[\s\S]*?\}\s*\]\]/g, "").trim();
}

/* ============================================================
   DELETE MARKERS
   ============================================================ */
export function parseAllDeleteMarkers(
  text: string
): { noteId: string; title: string }[] {
  const regex = /\[\[DELETE:\s*(\{[\s\S]*?\})\s*\]\]/g;
  const results: { noteId: string; title: string }[] = [];
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    try {
      const parsed = JSON.parse(match[1]);
      if (
        typeof parsed.noteId === "string" &&
        parsed.noteId.trim().length > 0
      ) {
        results.push({
          noteId: parsed.noteId.trim(),
          title: typeof parsed.title === "string" ? parsed.title.trim() : "",
        });
      }
    } catch (err) {
      console.warn("[parseAllDeleteMarkers] failed:", err);
    }
  }
  return results;
}

export function stripAllDeleteMarkers(text: string): string {
  return text.replace(/\[\[DELETE:\s*\{[\s\S]*?\}\s*\]\]/g, "").trim();
}

/* ============================================================
   BUILD CHAT HISTORY — dengan support image
   ============================================================ */
export type ChatAttachment = {
  mimeType: string;
  data: string; // base64 tanpa prefix
};

type ChatTurnWithImages = {
  role: "user" | "model";
  text: string;
  images?: ChatAttachment[];
};

/** Convert Attachment[] (dari ChatMessage) → ChatAttachment[] (untuk API) */
function attachmentsToChatAttachments(
  attachments: Attachment[] | undefined
): ChatAttachment[] | undefined {
  if (!attachments || attachments.length === 0) return undefined;

  const result: ChatAttachment[] = [];
  for (const a of attachments) {
    if (a.kind !== "image") continue;
    if (!a.data) continue;

    /* a.data = "data:image/png;base64,xxxx" */
    const commaIdx = a.data.indexOf(",");
    if (commaIdx === -1) continue;

    const meta = a.data.slice(0, commaIdx);
    const b64 = a.data.slice(commaIdx + 1);

    const mimeMatch = meta.match(/data:([^;]+)/);
    const mimeType = mimeMatch?.[1] || a.mimeType || "image/png";

    result.push({ mimeType, data: b64 });
  }

  return result.length > 0 ? result : undefined;
}

export function buildChatHistory(
  currentMessages: ChatMessage[],
  newUserText: string,
  contextHint?: string,
  userAttachments?: ChatAttachment[]
): ChatTurnWithImages[] {
  const raw: ChatTurnWithImages[] = [];

  if (contextHint) {
    raw.push({
      role: "user",
      text: `[KONTEKS SISTEM — informasi state aplikasi untukmu]\n${contextHint}`,
    });
    raw.push({
      role: "model",
      text: "Siap, aku catat konteksnya.",
    });
  }

  for (const m of currentMessages) {
    if (m.role === "user") {
      const imgs = attachmentsToChatAttachments(m.attachments);

      /* ⚡ Gabung extractedText dokumen ke text message */
      const docCtx = buildDocumentContext(m.attachments);
      const fullText = docCtx ? `${m.text}\n\n${docCtx}` : m.text;

      raw.push({
        role: "user",
        text: fullText,
        images: imgs,
      });
      continue;
    }

    if (m.scope === "chat") {
      const createdDrafts =
        m.noteDrafts?.filter((d) => d.status === "created") ?? [];
      const createdFolders =
        m.folderDrafts?.filter((d) => d.status === "created") ?? [];
      const deletedDrafts =
        m.deleteDrafts?.filter((d) => d.status === "deleted") ?? [];

      const parts: string[] = [];
      if (m.text) parts.push(m.text);

      if (createdFolders.length > 0) {
        parts.push(
          `[Folder dibuat: ${createdFolders.map((f) => f.path).join(", ")}]`
        );
      }

      if (createdDrafts.length > 0) {
        const fileList = createdDrafts
          .map((d) => {
            const noteId = d.createdNoteId ?? d.editNoteId ?? "-";
            const fullTitle =
              d.folder && !d.title.startsWith(`${d.folder}/`)
                ? `${d.folder}/${d.title}`
                : d.title;
            return `- id:${noteId} "${fullTitle}"${
              d.mode === "edit" ? " (diedit)" : ""
            }`;
          })
          .join("\n");
        parts.push(
          `[File tersimpan di Notebook (untuk revisi pakai [[EDIT:]] dengan id ini, jangan [[NOTE:]]):\n${fileList}]`
        );
      }

      if (deletedDrafts.length > 0) {
        parts.push(
          `[File dihapus ke Trash: ${deletedDrafts
            .map((d) => `"${d.title}" (id:${d.noteId})`)
            .join(", ")}]`
        );
      }

      raw.push({
        role: "model",
        text: parts.join("\n\n") || m.text,
      });
      continue;
    }

    if (m.scope === "jurnal" && !m.loading && m.journals.length > 0) {
      const total = m.journals.length;
      const list = m.journals
        .slice(0, 10)
        .map((j, i) => {
          const abs = (j.abstract || "")
            .replace(/<[^>]+>/g, "")
            .trim()
            .slice(0, 200);
          return (
            `${i + 1}. "${j.title}" — ${
              j.authors.slice(0, 3).join(", ") || "Anonim"
            } (${j.year ?? "—"}), dikutip ${j.citations ?? 0}x` +
            `${j.doi ? `, DOI ${j.doi}` : ""}` +
            `${abs ? `\n   Abstrak: ${abs}` : ""}`
          );
        })
        .join("\n");
      raw.push({
        role: "model",
        text: `[DATA CROSSREF — hasil "${m.query}" (${total} hasil, 10 teratas):\n${list}]`,
      });
      continue;
    }

    if (m.scope === "summary" && !m.loading && m.summary) {
      raw.push({
        role: "model",
        text: `[Ringkasan jurnal "${m.journal.title}": ${m.summary.slice(0, 400)}]`,
      });
      continue;
    }

    if (m.scope === "builder" && m.step === "done" && m.projectName) {
      raw.push({
        role: "model",
        text: `[Saya baru saja membuat project "${m.projectName}" dengan ${m.framework}]`,
      });
      continue;
    }
  }

  /* ⚡ Push user message BARU dengan attachments */
  raw.push({
    role: "user",
    text: newUserText,
    images:
      userAttachments && userAttachments.length > 0
        ? userAttachments
        : undefined,
  });

  /* ⚡ Merge consecutive same-role — TAPI jangan merge kalau ada images */
  const merged: ChatTurnWithImages[] = [];
  for (const m of raw) {
    const last = merged[merged.length - 1];
    if (last && last.role === m.role && !last.images && !m.images) {
      last.text += "\n\n" + m.text;
    } else {
      merged.push({ ...m });
    }
  }

  return merged.slice(-20);
}

/* ============================================================
   DOCUMENT ATTACHMENTS — gabungkan extractedText ke context
   ============================================================ */
export function buildDocumentContext(
  attachments: Attachment[] | undefined
): string | undefined {
  if (!attachments || attachments.length === 0) return undefined;

  const docs = attachments.filter(
    (a) => a.kind === "document" && a.extractedText
  );
  if (docs.length === 0) return undefined;

  const blocks: string[] = [];
  for (const d of docs) {
    blocks.push(
      `--- DOKUMEN: "${d.name}" (${Math.round(d.size / 1024)} KB)${
        d.extractedTruncated ? " [terpotong]" : ""
      } ---\n${d.extractedText}`
    );
  }

  return `[DOKUMEN YANG DIUPLOAD USER — untuk analisis, pakai data ini]:\n\n${blocks.join(
    "\n\n"
  )}`;
}

/* ============================================================
   SESSIONS
   ============================================================ */
const SESSIONS_KEY = "chat_sessions_v1";
const CURRENT_SESSION_KEY = "chat_current_session_v1";
const MAX_SESSIONS = 50;

export type ChatSession = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
};

export function loadSessions(): ChatSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function saveSessions(sessions: ChatSession[]): void {
  if (typeof window === "undefined") return;
  try {
    const trimmed = sessions
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, MAX_SESSIONS);
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(trimmed));
  } catch (err) {
    console.warn("[sessions] save failed:", err);
  }
}

export function getCurrentSessionId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(CURRENT_SESSION_KEY);
  } catch {
    return null;
  }
}

export function setCurrentSessionId(id: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (id) localStorage.setItem(CURRENT_SESSION_KEY, id);
    else localStorage.removeItem(CURRENT_SESSION_KEY);
  } catch {}
}

export function createNewSession(): ChatSession {
  const id = uid();
  const now = Date.now();
  return {
    id,
    title: "Percakapan baru",
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

export function generateSessionTitle(messages: ChatMessage[]): string {
  const firstUser = messages.find((m) => m.role === "user");
  if (!firstUser || firstUser.role !== "user") return "Percakapan baru";

  const text = firstUser.text.trim();
  if (text.length <= 40) return text;
  return text.slice(0, 40) + "...";
}

export function formatRelativeTime(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const min = Math.floor(diff / 60_000);
  const hour = Math.floor(diff / 3_600_000);
  const day = Math.floor(diff / 86_400_000);

  if (min < 1) return "Baru saja";
  if (min < 60) return `${min} menit lalu`;
  if (hour < 24) return `${hour} jam lalu`;
  if (day < 7) return `${day} hari lalu`;
  return new Date(timestamp).toLocaleDateString("id-ID");
}

/* ============================================================
   VIRTUAL FILE SYSTEM HELPERS
   ============================================================ */
export type SiblingFile = { title: string; content: string };

export function fileName(title: string): string {
  const parts = (title || "").split("/");
  return parts[parts.length - 1].trim();
}

export function isPreviewableHtml(title: string, content: string): boolean {
  const lower = (title || "").toLowerCase();
  if (lower.endsWith(".html") || lower.endsWith(".htm")) return true;
  return /<!DOCTYPE\s+html/i.test(content) || /<html[\s>]/i.test(content);
}

function resolveSibling(
  ref: string,
  siblings: SiblingFile[]
): SiblingFile | null {
  const clean = ref.replace(/^\.\//, "").split("?")[0].split("#")[0].trim();
  return (
    siblings.find(
      (s) => fileName(s.title).toLowerCase() === clean.toLowerCase()
    ) || null
  );
}

export function buildPreviewHtml(
  htmlContent: string,
  siblings: SiblingFile[]
): string {
  let html = htmlContent;

  html = html.replace(
    /<link\b[^>]*\brel=["']stylesheet["'][^>]*\/?>/gi,
    (tag) => {
      const hrefMatch = tag.match(/\bhref=["']([^"']+)["']/i);
      if (!hrefMatch) return tag;
      const file = resolveSibling(hrefMatch[1], siblings);
      if (!file) return tag;
      return `<style data-src="${hrefMatch[1]}">\n${file.content}\n</style>`;
    }
  );

  html = html.replace(
    /<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>\s*<\/script>/gi,
    (tag, src) => {
      const file = resolveSibling(src, siblings);
      if (!file) return tag;
      return `<script data-src="${src}">\n${file.content}\n</script>`;
    }
  );

  if (!/<base\b/i.test(html)) {
    if (/<head([^>]*)>/i.test(html)) {
      html = html.replace(
        /<head([^>]*)>/i,
        `<head$1>\n<base target="_blank">`
      );
    } else {
      html = `<base target="_blank">\n${html}`;
    }
  }

  return html;
}

export function detectProjectFolderFromDrafts(
  drafts: { title: string }[]
): string | null {
  const filesWithFolder = drafts.filter((d) => d.title.includes("/"));
  if (filesWithFolder.length === 0) return null;

  const folders = filesWithFolder.map((d) => {
    const parts = d.title.split("/");
    parts.pop();
    return parts.join("/");
  });

  const counts = new Map<string, number>();
  for (const f of folders) counts.set(f, (counts.get(f) || 0) + 1);

  let best: string | null = null;
  let bestCount = 0;
  for (const [f, c] of counts) {
    if (c > bestCount) {
      best = f;
      bestCount = c;
    }
  }
  return best;
}

export function groupFilesIntoFolder(
  files: { title: string; content: string }[],
  projectFolder: string | null
): { title: string; content: string }[] {
  if (!projectFolder) return files;
  return files.map((f) => ({
    title: f.title.includes("/") ? f.title : `${projectFolder}/${f.title}`,
    content: f.content,
  }));
}