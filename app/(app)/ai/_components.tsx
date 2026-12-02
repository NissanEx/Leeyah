"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  Loader2,
  AlertCircle,
  RefreshCw,
  Bookmark,
  BookmarkCheck,
  UserPlus,
  UserCheck,
  BadgeCheck,
  X,
  MapPin,
  Building2,
  FileText,
  FileCode,
  Network,
  CheckCircle2,
  XCircle,
  FolderOpen,
  FolderPlus,
  Folder,
  Code2,
  Terminal,
  ExternalLink,
  ChevronDown,
  Plus as PlusIcon,
  Trash2,
  MessageSquare,
} from "lucide-react";

import {
  BUILDER_FRAMEWORKS,
  PAGE_SIZE,
  GUEST_CHAT_LIMIT,
  sortByTab,
  formatRelativeTime,
  type ChatMessage,
  type UserResult,
  type ApiJournal,
  type NoteDraftPayload,
  type FolderDraftPayload,
  type DeleteDraftPayload,
} from "./_lib";
import MarkdownContent from "./components/MarkdownContent";
import { createClient } from "@/lib/supabase/client";
import AIAvatar from "./components/AIAvatar";
import TypewriterText from "./components/TypewriterText";

/* ============================================================
   HELPERS
   ============================================================ */
const CODE_EXTS = [
  ".html", ".htm", ".css", ".js", ".jsx", ".ts", ".tsx",
  ".py", ".json", ".sql", ".sh", ".txt",
  ".yml", ".yaml", ".toml", ".ini", ".conf", ".env", ".log",
];

function isMarkdownCode(content?: string): boolean {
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

function isCodeFile(
  title: string,
  content?: string,
  noteType?: string | null
): boolean {
  if (noteType === "code") return true;
  const lower = (title || "").toLowerCase();
  if (lower.endsWith(".md") || lower.endsWith(".mdx")) {
    return isMarkdownCode(content);
  }
  if (CODE_EXTS.some((ext) => lower.endsWith(ext))) return true;

  const titleKeywords = [
    "html", "css", "javascript", "typescript", "python",
    "code", "kode", "snippet", "script", "program",
  ];
  if (titleKeywords.some((k) => lower.includes(k))) return true;

  if (content && content.length > 20) {
    const c = content.trim();
    if (/<!DOCTYPE\s+html/i.test(c)) return true;
    if (/<html[\s>]/i.test(c)) return true;
    if (/<body[\s>]/i.test(c)) return true;
    if (/(function|const|let|var|=>|import\s+.*from)/i.test(c)) return true;
    if (/^(def|class|import|from)\s+/m.test(c)) return true;
  }

  return false;
}

/* ============================================================
   TYPED MARKDOWN — Efek ketik untuk balasan AI
   ============================================================ */
const TYPED_IDS_KEY = "ai_typed_message_ids_v1";

const typedIds: Set<string> = (() => {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = sessionStorage.getItem(TYPED_IDS_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
})();

function markAsTyped(id: string) {
  if (typedIds.has(id)) return;
  typedIds.add(id);
  if (typeof window === "undefined") return;
  try {
    const arr = Array.from(typedIds).slice(-500);
    sessionStorage.setItem(TYPED_IDS_KEY, JSON.stringify(arr));
  } catch {}
}

function TypedMarkdown({
  text,
  messageId,
}: {
  text: string;
  messageId: string;
}) {
  const skip = typedIds.has(messageId);
  const [displayed, setDisplayed] = useState(skip ? text : "");

  useEffect(() => {
    if (!text) {
      setDisplayed("");
      return;
    }

    if (typedIds.has(messageId)) {
      setDisplayed(text);
      return;
    }

    if (text.length < displayed.length) {
      setDisplayed(text);
      return;
    }

    if (text === displayed) return;

    const diff = text.length - displayed.length;
    const step =
      diff > 100
        ? Math.max(1, Math.ceil(diff / 40))
        : Math.max(1, Math.ceil(diff / 6));

    const timer = setTimeout(() => {
      setDisplayed(text.slice(0, displayed.length + step));
    }, 12);

    return () => clearTimeout(timer);
  }, [text, displayed, messageId]);

  useEffect(() => {
    if (
      text.length > 0 &&
      displayed === text &&
      !typedIds.has(messageId)
    ) {
      markAsTyped(messageId);
    }
  }, [displayed, text, messageId]);

  return <MarkdownContent text={displayed} />;
}

/* ============================================================
   THINKING DOTS
   ============================================================ */
export function ThinkingDots() {
  return (
    <div className="font-ai flex items-center gap-1.5">
      <span className="text-[13px] text-gray-300 sm:text-sm">Berpikir</span>
      <span className="flex gap-0.5">
        <span
          className="h-1 w-1 animate-bounce rounded-full bg-gray-300"
          style={{ animationDelay: "0ms" }}
        />
        <span
          className="h-1 w-1 animate-bounce rounded-full bg-gray-300"
          style={{ animationDelay: "150ms" }}
        />
        <span
          className="h-1 w-1 animate-bounce rounded-full bg-gray-300"
          style={{ animationDelay: "300ms" }}
        />
      </span>
    </div>
  );
}

/* ============================================================
   SUGGESTION CARD
   ============================================================ */
export function SuggestionCard({
  title,
  desc,
  onClick,
}: {
  title: string;
  desc: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full flex-col items-start gap-1 rounded-lg border border-white/20 bg-black/30 p-2.5 text-left backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-black/50 hover:shadow-lg sm:rounded-xl sm:p-3.5"
    >
      <p className="text-[11px] font-semibold leading-tight text-white sm:text-[13px]">
        {title}
      </p>
      <p className="text-[10px] leading-snug text-gray-300 sm:text-[11px]">
        {desc}
      </p>
    </button>
  );
}

/* ============================================================
   JOURNAL INLINE ITEM
   ============================================================ */
export function JournalInlineItem({
  journal,
  index,
  onOpen,
  isSaved,
  onToggleSave,
}: {
  journal: ApiJournal;
  index: number;
  onOpen: () => void;
  isSaved: boolean;
  onToggleSave: () => void;
}) {
  const year = journal.year ?? "—";
  const authors = journal.authors.slice(0, 2).join(", ") || "Anonim";
  const citations = journal.citations;

  return (
    <div className="flex gap-2">
      <span className="shrink-0 font-semibold text-gray-400">{index}.</span>

      <div className="min-w-0 flex-1">
        <button type="button" onClick={onOpen} className="block w-full text-left">
          <p className="font-semibold leading-snug text-gray-100 underline-offset-2 hover:text-white hover:underline">
            {journal.title}
          </p>
        </button>

        <p className="mt-0.5 text-[12px] text-gray-400">
          {authors}
          {year !== "—" && ` · ${year}`}
          {citations > 0 && ` · ${citations}× dikutip`}
        </p>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleSave();
        }}
        className={`shrink-0 self-start transition-colors ${
          isSaved ? "text-white" : "text-gray-400 hover:text-white"
        }`}
      >
        {isSaved ? (
          <BookmarkCheck size={13} strokeWidth={2.2} />
        ) : (
          <Bookmark size={13} strokeWidth={2.2} />
        )}
      </button>
    </div>
  );
}

/* ============================================================
   USER LIST ITEM
   ============================================================ */
export function UserListItem({
  user,
  isConnected,
  isPending,
  onOpen,
}: {
  user: UserResult;
  isConnected: boolean;
  isPending: boolean;
  onOpen: () => void;
}) {
  const name = user.full_name || "Tanpa nama";
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const subtitle =
    user.institution ||
    (user.city && user.country
      ? `${user.city}, ${user.country}`
      : user.city || user.country || "Independen");

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group -mx-1 flex w-full items-center gap-3 rounded-lg px-1 py-2 text-left transition-colors hover:bg-white/10"
    >
      <div className="relative shrink-0">
        {user.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.avatar_url}
            alt={name}
            className="h-9 w-9 rounded-full object-cover ring-1 ring-white/20"
          />
        ) : (
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-[11px] font-bold text-white ring-1 ring-white/20">
            {initials}
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-[12px] font-semibold text-gray-100">
            {name}
          </p>
          <BadgeCheck size={11} className="shrink-0 text-blue-400" />
        </div>
        <p className="mt-0.5 truncate text-[10px] text-gray-400">{subtitle}</p>
      </div>

      <div className="shrink-0">
        {isConnected ? (
          <UserCheck size={14} className="text-emerald-400" />
        ) : isPending ? (
          <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-semibold text-amber-300">
            Pending
          </span>
        ) : (
          <UserPlus
            size={14}
            className="text-gray-400 transition-colors group-hover:text-white"
          />
        )}
      </div>
    </button>
  );
}

/* ============================================================
   NOTE DRAFT CARD
   ============================================================ */
export function NoteDraftCard({
  msgId,
  draft,
  onSave,
  folders,
}: {
  msgId: string;
  draft: NoteDraftPayload;
  onSave: (
    msgId: string,
    title: string,
    content: string,
    folder: string | null
  ) => void;
  folders: string[];
}) {
  const router = useRouter();
  const [folder, setFolder] = React.useState<string | null>(draft.folder);
  const [pickerOpen, setPickerOpen] = React.useState(false);

  const lowerTitle = (draft.title || "").toLowerCase();

  const isPpt =
    lowerTitle.includes("ppt") ||
    lowerTitle.includes("presentasi") ||
    lowerTitle.includes("slide") ||
    lowerTitle.includes("powerpoint") ||
    lowerTitle.endsWith(".pptx") ||
    lowerTitle.endsWith(".ppt") ||
    ((draft.content.match(/#\s*slide\s*\d+/gi) || []).length >= 3);

  const codeFile = !isPpt && isCodeFile(draft.title, draft.content);

  if (draft.status === "created") {
    return (
      <div className="flex items-start gap-2.5">
        <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-400" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-white">
            {isPpt
              ? "Presentasi tersimpan"
              : codeFile
              ? "Kode tersimpan"
              : "Dokumen tersimpan"}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-gray-400">
            {draft.folder ? `${draft.folder}/` : ""}
            {draft.title}
          </p>
          <div className="mt-1.5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (!draft.createdNoteId) return;
                if (codeFile) {
                  sessionStorage.setItem(
                    "open_code_note_after_load",
                    draft.createdNoteId
                  );
                  router.push("/notebook");
                  return;
                }
                const url = isPpt
                  ? `https://docs.google.com/presentation/d/${draft.createdNoteId}/edit`
                  : `https://docs.google.com/document/d/${draft.createdNoteId}/edit`;
                window.open(url, "_blank", "noopener,noreferrer");
              }}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-400 underline-offset-2 hover:text-white hover:underline"
            >
              <ExternalLink size={10} />
              {isPpt
                ? "Buka di Google Slides"
                : codeFile
                ? "Buka di Notepad"
                : "Buka di Google Docs"}
            </button>

            <Link
              href="/notebook"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-500 underline-offset-2 hover:text-white hover:underline"
            >
              Lihat di Notebook
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (draft.status === "error") {
    return (
      <div className="flex items-start gap-2.5">
        <XCircle size={14} className="mt-0.5 shrink-0 text-red-400" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-white">Gagal menyimpan</p>
          <p className="mt-0.5 text-[11px] text-gray-400">{draft.errorText}</p>
          <button
            type="button"
            onClick={() => onSave(msgId, draft.title, draft.content, folder)}
            className="mt-1.5 text-[11px] font-medium text-gray-400 underline-offset-2 hover:text-white hover:underline"
          >
            Coba lagi manual
          </button>
        </div>
      </div>
    );
  }

  const isCreating = draft.status === "creating";

  return (
    <div className="rounded-xl border border-white/20 bg-black/40 px-3.5 py-3 backdrop-blur-md">
      <div className="flex items-start gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
          {codeFile ? (
            <FileCode size={14} className="text-gray-300" />
          ) : (
            <FileText size={14} className="text-gray-300" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
            {draft.mode === "edit"
              ? codeFile
                ? "Edit Kode"
                : "Edit Dokumen"
              : codeFile
              ? "Draft Kode"
              : "Draft Dokumen"}
          </p>
          <p className="mt-0.5 text-[13px] font-bold leading-snug text-white">
            {draft.title}
          </p>
        </div>
      </div>

      <div className="relative mt-2.5 overflow-hidden rounded-lg border border-white/10 bg-black/50">
        <p className="border-b border-white/10 px-3 pt-2 pb-1.5 text-[10px] font-medium uppercase tracking-wider text-gray-400">
          Preview
        </p>
        <div className="max-h-[160px] overflow-hidden px-3 pb-2 text-[11px] leading-relaxed text-gray-200 [&_h1]:text-[13px] [&_h1]:font-bold [&_h1]:text-white [&_h1]:mb-1 [&_h1]:mt-1.5 [&_h1:first-child]:mt-0 [&_h2]:text-[12px] [&_h2]:font-semibold [&_h2]:text-white [&_h2]:mb-0.5 [&_h2]:mt-1.5 [&_h3]:text-[11px] [&_h3]:font-semibold [&_h3]:text-gray-100 [&_h3]:mb-0.5 [&_h3]:mt-1 [&_p]:mb-1 [&_ul]:mb-1 [&_ul]:ml-3 [&_ul]:list-disc [&_ol]:mb-1 [&_ol]:ml-3 [&_ol]:list-decimal [&_li]:mb-0.5 [&_strong]:font-semibold [&_strong]:text-white">
          <MarkdownContent text={draft.content} />
        </div>
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-black/50 to-transparent" />
        <p className="relative border-t border-white/10 px-3 py-1.5 text-[10px] italic text-gray-400">
          {draft.content.length} karakter · {draft.content.split("\n").length} baris
        </p>
      </div>

      {!codeFile && (
        <div className="mt-2.5">
          <p className="mb-1.5 text-[11px] font-medium text-gray-300">
            Simpan di folder:
          </p>
          <div className="relative">
            <button
              type="button"
              onClick={() => setPickerOpen((v) => !v)}
              disabled={isCreating}
              className="flex w-full items-center gap-2 rounded-lg border border-white/20 bg-black/50 px-3 py-1.5 text-left transition hover:border-white/40 disabled:opacity-50"
            >
              <FolderOpen size={12} className="shrink-0 text-gray-400" />
              <span className="flex-1 truncate text-[12px] font-medium text-white">
                {folder ?? "Umum (tanpa folder)"}
              </span>
              <ChevronDown size={11} className="shrink-0 text-gray-400" />
            </button>

            {pickerOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setPickerOpen(false)}
                />
                <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-56 overflow-y-auto rounded-lg border border-white/20 bg-[#1C1F26] shadow-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setFolder(null);
                      setPickerOpen(false);
                    }}
                    className={`flex w-full items-center gap-2 border-b border-white/10 px-3 py-2 text-left transition hover:bg-white/10 ${
                      folder === null ? "bg-white/5" : ""
                    }`}
                  >
                    <FileText size={12} className="shrink-0 text-gray-400" />
                    <span className="text-[12px] font-medium text-white">
                      Umum
                    </span>
                  </button>
                  {folders.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => {
                        setFolder(f);
                        setPickerOpen(false);
                      }}
                      className={`flex w-full items-center gap-2 border-b border-white/10 px-3 py-2 text-left transition last:border-b-0 hover:bg-white/10 ${
                        folder === f ? "bg-white/5" : ""
                      }`}
                    >
                      <Folder
                        size={12}
                        className="shrink-0 text-gray-400"
                        strokeWidth={1.6}
                      />
                      <span className="truncate text-[12px] font-medium text-white">
                        {f}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <div className="mt-2.5 flex justify-end">
        {isCreating ? (
          <span className="flex items-center gap-1.5 text-[11px] font-medium text-gray-400">
            <Loader2 size={11} className="animate-spin" />
            Menyimpan...
          </span>
        ) : (
          <span className="text-[10px] italic text-gray-500">Auto-save</span>
        )}
      </div>

      {draft.mode === "edit" && (
        <p className="mt-1.5 text-right text-[10px] text-gray-400">
          ⚠️ Ini akan menimpa isi {codeFile ? "file" : "dokumen"} lama
        </p>
      )}
    </div>
  );
}

/* ============================================================
   FOLDER DRAFT CARD
   ============================================================ */
export function FolderDraftCard({
  msgId,
  draft,
  onCreate,
}: {
  msgId: string;
  draft: FolderDraftPayload;
  onCreate: (msgId: string, path: string) => void;
}) {
  if (draft.status === "created") {
    return (
      <div className="flex items-start gap-2.5">
        <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-400" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-white">Folder dibuat</p>
          <p className="mt-0.5 truncate text-[11px] text-gray-400">
            {draft.path}
          </p>
        </div>
      </div>
    );
  }

  if (draft.status === "error") {
    return (
      <div className="flex items-start gap-2.5">
        <XCircle size={14} className="mt-0.5 shrink-0 text-red-400" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-white">
            Gagal buat folder
          </p>
          <p className="mt-0.5 text-[11px] text-gray-400">{draft.errorText}</p>
          <button
            type="button"
            onClick={() => onCreate(msgId, draft.path)}
            className="mt-1.5 text-[11px] font-medium text-gray-400 underline-offset-2 hover:text-white hover:underline"
          >
            Coba lagi
          </button>
        </div>
      </div>
    );
  }

  const isCreating = draft.status === "creating";

  return (
    <div className="rounded-xl border border-white/20 bg-black/40 px-3.5 py-3 backdrop-blur-md">
      <div className="flex items-start gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
          <FolderPlus size={14} className="text-gray-300" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
            Folder Baru
          </p>
          <p className="mt-0.5 truncate text-[13px] font-bold leading-snug text-white">
            {draft.path}
          </p>
        </div>
      </div>

      <div className="mt-2.5 flex justify-end">
        {isCreating ? (
          <span className="flex items-center gap-1.5 text-[11px] font-medium text-gray-400">
            <Loader2 size={11} className="animate-spin" />
            Membuat folder...
          </span>
        ) : (
          <span className="text-[10px] italic text-gray-500">Auto-create</span>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   DELETE DRAFT CARD
   ============================================================ */
export function DeleteDraftCard({
  msgId,
  draft,
  onDelete,
}: {
  msgId: string;
  draft: DeleteDraftPayload;
  onDelete: (msgId: string, noteId: string, title: string) => void;
}) {
  if (draft.status === "deleted") {
    return (
      <div className="flex items-start gap-2.5">
        <Trash2 size={14} className="mt-0.5 shrink-0 text-gray-400" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-white">
            Dipindahkan ke Trash
          </p>
          <p className="mt-0.5 truncate text-[11px] text-gray-400">
            {draft.title}
          </p>
        </div>
      </div>
    );
  }

  if (draft.status === "error") {
    return (
      <div className="flex items-start gap-2.5">
        <XCircle size={14} className="mt-0.5 shrink-0 text-red-400" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-white">Gagal menghapus</p>
          <p className="mt-0.5 text-[11px] text-gray-400">{draft.errorText}</p>
          <button
            type="button"
            onClick={() => onDelete(msgId, draft.noteId, draft.title)}
            className="mt-1.5 text-[11px] font-medium text-gray-400 underline-offset-2 hover:text-white hover:underline"
          >
            Coba lagi
          </button>
        </div>
      </div>
    );
  }

  const isDeleting = draft.status === "deleting";

  return (
    <div className="rounded-xl border border-red-500/30 bg-red-950/40 px-3.5 py-3 backdrop-blur-md">
      <div className="flex items-start gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-500/20">
          {isDeleting ? (
            <Loader2 size={14} className="animate-spin text-red-400" />
          ) : (
            <Trash2 size={14} className="text-red-400" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-red-400">
            {isDeleting ? "Menghapus..." : "Akan Dihapus"}
          </p>
          <p className="mt-0.5 truncate text-[13px] font-bold leading-snug text-white">
            {draft.title || "(tanpa judul)"}
          </p>
          <p className="mt-1 text-[11px] leading-snug text-red-200/70">
            Dipindahkan ke Trash. Bisa dipulihkan dari menu Trash.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   PROFILE MODAL
   ============================================================ */
export function ProfileModal({
  user,
  isConnected,
  isPending,
  onClose,
  onConnect,
  onCancel,
}: {
  user: UserResult;
  isConnected: boolean;
  isPending: boolean;
  onClose: () => void;
  onConnect: () => void;
  onCancel: () => void;
}) {
  const [connecting, setConnecting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [notebooks, setNotebooks] = useState<
    { id: string; title: string; category: string }[]
  >([]);
  const [nbLoading, setNbLoading] = useState(true);
  const [stats, setStats] = useState({ referensi: 0, notebook: 0 });

  const supabase = createClient();
  const name = user.full_name || "Tanpa nama";
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  const location =
    user.city && user.country
      ? `${user.city}, ${user.country}`
      : user.city || user.country || null;

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setNbLoading(true);
      try {
        const { data: notes } = await supabase
          .from("notes")
          .select("id, title, folder, updated_at")
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false })
          .limit(2);

        const { count: nbCount } = await supabase
          .from("notes")
          .select("*", { count: "exact", head: true })
          .eq("user_id", user.id);

        const { count: refCount } = await supabase
          .from("saved_refs")
          .select("*", { count: "exact", head: true })
          .eq("user_id", user.id);

        if (cancelled) return;

        setNotebooks(
          (notes ?? []).map((n) => ({
            id: n.id,
            title: n.title || "Tanpa judul",
            category: n.folder || "Notebook",
          }))
        );
        setStats({ referensi: refCount ?? 0, notebook: nbCount ?? 0 });
      } catch (err) {
        console.warn("[ProfileModal] load error:", err);
      } finally {
        if (!cancelled) setNbLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

  const handleConnectClick = async () => {
    setConnecting(true);
    try {
      await onConnect();
    } finally {
      setConnecting(false);
    }
  };

  const handleCancelClick = async () => {
    if (!confirm("Batalkan permintaan koneksi?")) return;
    setCancelling(true);
    try {
      await onCancel();
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#1C1F26] shadow-2xl"
      >
        <div className="relative h-32 shrink-0 overflow-hidden bg-gradient-to-br from-gray-800 via-gray-900 to-black">
          {user.cover_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.cover_url}
              alt="Cover"
              className="h-full w-full object-cover opacity-80"
            />
          ) : (
            <div className="h-full w-full bg-[radial-gradient(circle_at_30%_50%,rgba(255,255,255,0.05),transparent_60%)]" />
          )}
          <div className="absolute right-3 top-3">
            <button
              type="button"
              onClick={onClose}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/60"
              aria-label="Tutup"
            >
              <X size={13} />
            </button>
          </div>
        </div>

        <div className="relative shrink-0 px-5">
          <div className="absolute -top-10 left-5">
            {user.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatar_url}
                alt={name}
                className="h-20 w-20 rounded-full border-4 border-[#1C1F26] object-cover shadow-md"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#1C1F26] bg-white/10 text-xl font-bold text-white shadow-md">
                {initials}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 pt-12 [scrollbar-width:thin]">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate text-base font-bold tracking-tight text-white">
              {name}
            </h3>
            <BadgeCheck size={14} className="shrink-0 text-blue-400" />
          </div>

          {user.bio ? (
            <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-gray-300">
              {user.bio}
            </p>
          ) : (
            <p className="mt-1 text-[11px] italic text-gray-500">
              Belum ada bio
            </p>
          )}

          <p className="mt-1 flex items-center gap-1.5 text-[10px] text-gray-400">
            <Building2 size={10} className="shrink-0 text-gray-500" />
            {user.institution || "Independen"}
          </p>

          {location && (
            <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-gray-400">
              <MapPin size={10} className="shrink-0" />
              {location}
            </p>
          )}

          <div className="mt-3">
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-[11px] font-bold text-gray-200">Notebook</h4>
              {stats.notebook > 0 && (
                <span className="text-[9px] font-medium text-gray-500">
                  {stats.notebook} total
                </span>
              )}
            </div>

            {nbLoading ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 size={14} className="animate-spin text-gray-400" />
              </div>
            ) : notebooks.length === 0 ? (
              <div className="rounded-lg border border-dashed border-white/10 bg-white/5 px-3 py-4 text-center">
                <p className="text-[10px] font-medium text-gray-400">
                  Belum ada notebook
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                {notebooks.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 p-2"
                  >
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-black/40 text-gray-400">
                      <BookOpen size={12} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[10px] font-semibold text-gray-200">
                        {c.title}
                      </p>
                      <p className="truncate text-[9px] text-gray-500">
                        {c.category}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="h-3" />
        </div>

        <div className="shrink-0 border-t border-white/10 bg-[#1C1F26] px-5">
          <div className="grid grid-cols-2 gap-3 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/10">
                <FileText size={11} className="text-gray-300" />
              </div>
              <div>
                <p className="text-[9px] font-medium text-gray-400">Referensi</p>
                <p className="text-[11px] font-bold text-white">
                  {stats.referensi}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/10">
                <BookOpen size={11} className="text-gray-300" />
              </div>
              <div>
                <p className="text-[9px] font-medium text-gray-400">Notebook</p>
                <p className="text-[11px] font-bold text-white">
                  {stats.notebook}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-white/10 py-3">
            {isConnected ? (
              <Link
                href="/connectivity"
                className="flex w-full items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-xs font-semibold text-gray-900 hover:bg-gray-200"
              >
                <Network size={13} />
                Lihat di Graph
              </Link>
            ) : isPending ? (
              <>
                <div className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-amber-500/20 px-4 py-2.5 text-xs font-semibold text-amber-300">
                  <Loader2 size={13} />
                  Menunggu
                </div>
                <button
                  type="button"
                  onClick={handleCancelClick}
                  disabled={cancelling}
                  className="flex items-center justify-center gap-1.5 rounded-full border border-red-500/30 bg-transparent px-4 py-2.5 text-xs font-semibold text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                >
                  {cancelling ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <X size={13} />
                  )}
                  {cancelling ? "..." : "Batalkan"}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleConnectClick}
                disabled={connecting}
                className="flex w-full items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-xs font-semibold text-gray-900 hover:bg-gray-200 disabled:opacity-50"
              >
                {connecting ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <UserPlus size={13} />
                )}
                {connecting ? "Menghubungkan..." : "Hubungkan"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   LOGIN PROMPT
   ============================================================ */
export function LoginPrompt({
  show,
  onClose,
}: {
  show: boolean;
  onClose: () => void;
}) {
  if (!show) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm overflow-hidden rounded-3xl border border-white/10 bg-[#1C1F26] shadow-2xl"
      >
        <div className="relative bg-gradient-to-br from-gray-800 to-[#1C1F26] px-6 pb-6 pt-8">
          <div className="mb-4 flex justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20">
              <svg
                viewBox="0 0 100 100"
                className="h-10 w-10 overflow-visible"
                preserveAspectRatio="xMidYMid meet"
              >
                <defs>
                  <radialGradient id="login-halo" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#fff" stopOpacity="0.9" />
                    <stop offset="40%" stopColor="#999" stopOpacity="0.5" />
                    <stop offset="100%" stopColor="#000" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="50" cy="50" r="50" fill="url(#login-halo)" />
                <ellipse
                  cx="50"
                  cy="50"
                  rx="42"
                  ry="6"
                  fill="#fff"
                  opacity="0.9"
                  transform="rotate(-22 50 50)"
                />
                <circle cx="50" cy="50" r="16" fill="#fff" />
                <circle
                  cx="50"
                  cy="50"
                  r="17"
                  fill="none"
                  stroke="#1C1F26"
                  strokeWidth="1.8"
                  opacity="0.95"
                />
              </svg>
            </div>
          </div>
          <h3 className="text-center text-lg font-bold text-white">
            Mau lanjut chat?
          </h3>
          <p className="mt-1 text-center text-xs text-gray-400">
            Kamu sudah menggunakan {GUEST_CHAT_LIMIT} chat gratis
          </p>
        </div>

        <div className="px-6 py-5">
          <p className="mb-5 text-center text-sm text-gray-300">
            Login atau daftar gratis untuk melanjutkan percakapan tanpa batas.
          </p>

          <div className="flex flex-col gap-2">
            <Link
              href="/login?redirect=/ai"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-semibold text-gray-900 transition-colors hover:bg-gray-200"
            >
              Login / Daftar
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-full border border-white/20 bg-transparent px-4 py-2.5 text-sm font-medium text-gray-300 transition-colors hover:bg-white/5 hover:text-white"
            >
              Nanti saja
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   MESSAGE RENDERER PROPS
   ============================================================ */
type MessageRendererProps = {
  msg: ChatMessage;
  savedIds: Set<string>;
  connectionsSet: Set<string>;
  pendingSet: Set<string>;
  summaryDoneMap: Record<string, boolean>;
  onToggleSave: (j: ApiJournal) => void;
  onSummarize: (j: ApiJournal) => void;
  onRetrySearch: (query: string, scope: "jurnal" | "orang") => void;
  onOpenUser: (u: UserResult) => void;
  onSetSummaryDone: (id: string) => void;
  builderProjectName: string;
  setBuilderProjectName: (s: string) => void;
  onPickFramework: (msgId: string, frameworkId: string) => void;
  onClarifyAnswer: (msgId: string, answer: string) => void;
  onPickLevel: (
    msgId: string,
    level: "pemula" | "general" | "advanced"
  ) => void;
  onPickSplit: (msgId: string, mode: "1file" | "multi") => void;
  onSubmitProjectName: (msgId: string, framework: string) => void;
  onPickFolder: (
    msgId: string,
    framework: string,
    projectName: string
  ) => void;
  onSaveNoteDraft: (
    msgId: string,
    title: string,
    content: string,
    folder: string | null
  ) => void;
  onSaveAllDrafts?: (msgId: string) => void;
  onCreateFolderDraft: (msgId: string, path: string) => void;
  onDeleteNoteDraft: (
    msgId: string,
    noteId: string,
    title: string
  ) => void;
  userFolders: string[];
};

/* ============================================================
   MESSAGE RENDERER
   ============================================================ */
export const MessageRenderer = React.memo(function MessageRenderer(
  props: MessageRendererProps
) {
  const { msg } = props;

  /* ─── USER ─── */
  if (msg.role === "user") {
    return (
      <div className="mb-5 flex items-start justify-end gap-2 sm:mb-6">
        <div className="flex max-w-[85%] flex-col items-end gap-1.5">
          {msg.attachments && msg.attachments.length > 0 && (
            <div className="flex flex-wrap justify-end gap-1.5">
              {msg.attachments.map((a) => (
                <div key={a.id}>
                  {a.kind === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={a.data}
                      alt={a.name}
                      className="max-h-32 max-w-[200px] rounded-lg border border-white/20 object-cover"
                    />
                  ) : (
                    <div className="flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/40 px-2.5 py-1.5">
                      <FileText size={12} className="text-gray-300" />
                      <span className="max-w-[120px] truncate text-[11px] font-medium text-gray-200">
                        {a.name}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {msg.text && (
            <div className="rounded-2xl rounded-tr-sm border border-white/10 bg-white/20 px-4 py-2.5 text-[13px] leading-relaxed text-white shadow-sm backdrop-blur-md sm:text-sm">
              {msg.text}
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ─── BUILDER ─── */
  if (msg.scope === "builder") {
    return <BuilderBlock {...props} msg={msg} />;
  }

  /* ─── SUMMARY ─── */
  if (msg.scope === "summary") {
    return <SummaryBlock {...props} msg={msg} />;
  }

  /* ─── CHAT ─── */
  if (msg.scope === "chat") {
    const hasNoteDrafts = !!(msg.noteDrafts && msg.noteDrafts.length > 0);
    const hasFolderDrafts = !!(msg.folderDrafts && msg.folderDrafts.length > 0);
    const hasDeleteDrafts = !!(msg.deleteDrafts && msg.deleteDrafts.length > 0);
    const anyPending =
      (hasNoteDrafts &&
        msg.noteDrafts!.some(
          (d) => d.status === "pending" || d.status === "error"
        )) ||
      (hasFolderDrafts &&
        msg.folderDrafts!.some(
          (d) => d.status === "pending" || d.status === "error"
        ));

    const nothingToShow =
      !msg.text && !hasNoteDrafts && !hasFolderDrafts && !hasDeleteDrafts;

    return (
      <div className="mb-5 flex items-start gap-2.5 sm:mb-6 sm:gap-3">
        <AIAvatar size="md" animated={msg.loading && !msg.text} />
        <div className="min-w-0 flex-1 overflow-hidden pt-0.5">
          {nothingToShow && msg.loading ? (
            <ThinkingDots />
          ) : nothingToShow && !msg.loading ? (
            <p className="font-ai text-[13px] italic text-gray-300 sm:text-sm">
              Selesai tanpa output teks
            </p>
          ) : (
            <>
              {/* ⚡ SINGLE INSTANCE TypedMarkdown — gak remount saat loading→done */}
              {msg.text && (
                <div className="font-ai text-[13px] leading-relaxed text-gray-100 sm:text-sm">
                  <div className="max-w-full overflow-hidden break-words">
                    <TypedMarkdown text={msg.text} messageId={msg.id} />
                  </div>
                  {msg.loading && (
                    <span className="ml-0.5 inline-block h-3 w-1 animate-pulse bg-gray-300 align-middle" />
                  )}
                </div>
              )}

              {/* Folder drafts */}
              {hasFolderDrafts && (
                <div className={msg.text ? "mt-2 space-y-2" : "space-y-2"}>
                  {msg.folderDrafts!.map((draft, i) => (
                    <FolderDraftCard
                      key={`${msg.id}-folder-${i}-${draft.path}`}
                      msgId={msg.id}
                      draft={draft}
                      onCreate={props.onCreateFolderDraft}
                    />
                  ))}
                </div>
              )}

              {/* Note drafts */}
              {hasNoteDrafts && (
                <div className={msg.text ? "mt-2 space-y-2" : "space-y-2"}>
                  {msg.noteDrafts!.length > 1 && anyPending && (
                    <div className="flex items-center justify-between rounded-xl border border-white/20 bg-black/40 px-3 py-2 backdrop-blur-md">
                      <p className="text-[11px] font-medium text-gray-200">
                        {msg.noteDrafts!.length} file siap disimpan
                      </p>
                      <button
                        type="button"
                        onClick={() => props.onSaveAllDrafts?.(msg.id)}
                        className="rounded-lg bg-white px-3 py-1.5 text-[11px] font-semibold text-gray-900 hover:bg-gray-200"
                      >
                        Simpan Semua
                      </button>
                    </div>
                  )}

                  {msg.noteDrafts!.map((draft, i) => (
                    <NoteDraftCard
                      key={`${msg.id}-${i}-${draft.title}`}
                      msgId={msg.id}
                      draft={draft}
                      onSave={props.onSaveNoteDraft}
                      folders={props.userFolders}
                    />
                  ))}
                </div>
              )}

              {/* Delete drafts */}
              {hasDeleteDrafts && (
                <div className={msg.text ? "mt-2 space-y-2" : "space-y-2"}>
                  {msg.deleteDrafts!.map((draft, i) => (
                    <DeleteDraftCard
                      key={`${msg.id}-delete-${i}-${draft.noteId}`}
                      msgId={msg.id}
                      draft={draft}
                      onDelete={props.onDeleteNoteDraft}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  return <SearchBlock {...props} msg={msg} />;
});

/* ============================================================
   BUILDER BLOCK
   ============================================================ */
type BuilderMsg = Extract<ChatMessage, { role: "assistant"; scope: "builder" }>;

function BuilderBlock({
  msg,
  builderProjectName,
  setBuilderProjectName,
  onPickFramework,
  onClarifyAnswer,
  onPickLevel,
  onPickSplit,
  onSubmitProjectName,
  onPickFolder,
}: MessageRendererProps & { msg: BuilderMsg }) {
  const isElectron =
    typeof window !== "undefined" && !!window.electronAPI?.isElectron;

  return (
    <div className="mb-5 flex items-start gap-2.5 sm:mb-6 sm:gap-3">
      <AIAvatar size="md" animated={msg.step === "generating"} />
      <div className="min-w-0 flex-1 overflow-hidden pt-0.5">
        {msg.step === "clarify" && (
          <div className="font-ai">
            <p className="mb-3 text-[13px] text-gray-100 sm:text-sm">
              {msg.question ||
                "Website apa yang mau dibuat? Pilih salah satu di bawah, atau ketik sendiri jenisnya."}
            </p>
            <div className="flex flex-wrap gap-2">
              {(msg.options || [
                "Portfolio",
                "Blog",
                "Toko Online",
                "Landing Page",
                "Company Profile",
                "Dashboard",
              ]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => onClarifyAnswer(msg.id, opt)}
                  className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[12px] font-medium text-gray-200 transition-all hover:border-white/40 hover:bg-white/20 hover:text-white"
                >
                  {opt}
                </button>
              ))}
            </div>
            <p className="mt-3 text-[11px] italic text-gray-400">
              Atau ketik sendiri di bawah — misal &quot;website portofolio untuk fotografer&quot;.
            </p>
          </div>
        )}

        {msg.step === "level" && (
          <div className="font-ai">
            <p className="mb-3 text-[13px] text-gray-100 sm:text-sm">
              Oke,{" "}
              <span className="font-semibold text-white">
                {msg.userClarification}
              </span>
              . Sekarang pilih level pembuatannya:
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => onPickLevel(msg.id, "pemula")}
                className="group flex flex-col items-start gap-1 rounded-xl border border-white/20 bg-black/30 p-3.5 text-left backdrop-blur-md transition-all hover:border-emerald-400/50 hover:bg-emerald-500/10"
              >
                <span className="text-[13px] font-bold text-white">
                  Pemula
                </span>
                <span className="text-[10.5px] leading-relaxed text-gray-300 group-hover:text-gray-200">
                  HTML + CSS sederhana. Tanpa framework. Langsung jalan di browser.
                </span>
              </button>

              <button
                type="button"
                onClick={() => onPickLevel(msg.id, "general")}
                className="group flex flex-col items-start gap-1 rounded-xl border border-white/20 bg-black/30 p-3.5 text-left backdrop-blur-md transition-all hover:border-blue-400/50 hover:bg-blue-500/10"
              >
                <span className="text-[13px] font-bold text-white">
                  General
                </span>
                <span className="text-[10.5px] leading-relaxed text-gray-300 group-hover:text-gray-200">
                  Pakai framework populer (Next.js). Rekomendasi untuk kebanyakan kasus.
                </span>
              </button>

              <button
                type="button"
                onClick={() => onPickLevel(msg.id, "advanced")}
                className="group flex flex-col items-start gap-1 rounded-xl border border-white/20 bg-black/30 p-3.5 text-left backdrop-blur-md transition-all hover:border-violet-400/50 hover:bg-violet-500/10"
              >
                <span className="text-[13px] font-bold text-white">
                  Advanced
                </span>
                <span className="text-[10.5px] leading-relaxed text-gray-300 group-hover:text-gray-200">
                  Saya pilih framework sendiri. Mau kontrol penuh.
                </span>
              </button>
            </div>
          </div>
        )}

        {msg.step === "split" && (
          <div className="font-ai">
            <p className="mb-3 text-[13px] text-gray-100 sm:text-sm">
              Website pemula. Mau struktur file seperti apa?
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onPickSplit(msg.id, "1file")}
                className="group flex flex-col items-start gap-1 rounded-xl border border-white/20 bg-black/30 p-3.5 text-left backdrop-blur-md transition-all hover:border-emerald-400/50 hover:bg-emerald-500/10"
              >
                <span className="text-[13px] font-bold text-white">
                  1 File HTML
                </span>
                <span className="text-[10.5px] leading-relaxed text-gray-300 group-hover:text-gray-200">
                  Semua inline (CSS + JS di dalam HTML). Paling simpel — klik 2x langsung jalan.
                </span>
              </button>

              <button
                type="button"
                onClick={() => onPickSplit(msg.id, "multi")}
                className="group flex flex-col items-start gap-1 rounded-xl border border-white/20 bg-black/30 p-3.5 text-left backdrop-blur-md transition-all hover:border-blue-400/50 hover:bg-blue-500/10"
              >
                <span className="text-[13px] font-bold text-white">
                  Multi File
                </span>
                <span className="text-[10.5px] leading-relaxed text-gray-300 group-hover:text-gray-200">
                  index.html + style.css + script.js terpisah. Lebih rapi & mudah diedit.
                </span>
              </button>
            </div>
          </div>
        )}

        {msg.step === "framework" && (
          <div className="font-ai">
            <p className="mb-3 text-[13px] text-gray-100 sm:text-sm">
              {msg.userClarification
                ? `Oke, ${msg.userClarification}. Mau pakai framework apa?`
                : "Oke! Mau pakai framework apa?"}
            </p>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {BUILDER_FRAMEWORKS.map((fw) => (
                <button
                  key={fw.id}
                  type="button"
                  onClick={() => onPickFramework(msg.id, fw.id)}
                  className="group relative flex flex-col items-start gap-0.5 rounded-lg border border-white/20 bg-black/30 p-2.5 text-left backdrop-blur-md transition-all hover:border-white/40 hover:shadow-sm"
                >
                  {fw.tag && (
                    <span className="absolute right-1.5 top-1.5 rounded bg-white px-1 py-0.5 text-[7px] font-bold uppercase tracking-wider text-black">
                      {fw.tag}
                    </span>
                  )}
                  <span className="text-[11px] font-bold text-white">
                    {fw.label}
                  </span>
                  <span className="text-[9px] text-gray-300">{fw.desc}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {msg.step === "name" && (
          <div className="font-ai">
            <p className="mb-3 text-[13px] text-gray-100 sm:text-sm">
              Siap! Framework{" "}
              <span className="font-semibold text-white">
                {BUILDER_FRAMEWORKS.find((f) => f.id === msg.framework)
                  ?.label ||
                  (msg.framework === "plain-html"
                    ? "HTML + CSS"
                    : msg.framework)}
              </span>
              . Nama project-nya apa?
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={builderProjectName}
                onChange={(e) => setBuilderProjectName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    onSubmitProjectName(msg.id, msg.framework || "");
                  }
                }}
                placeholder="my-portfolio"
                autoFocus
                className="flex-1 rounded-lg border border-white/20 bg-black/40 px-3 py-2 text-sm text-white placeholder-gray-500 backdrop-blur-md focus:border-white/40 focus:outline-none"
              />
              <button
                type="button"
                onClick={() =>
                  onSubmitProjectName(msg.id, msg.framework || "")
                }
                disabled={!builderProjectName.trim()}
                className="rounded-lg bg-white px-4 py-2 text-xs font-medium text-gray-900 transition hover:bg-gray-200 disabled:opacity-40"
              >
                Lanjut
              </button>
            </div>
            <p className="mt-1.5 text-[10px] text-gray-400">
              Hanya huruf, angka, strip (-), dan garis bawah (_).
            </p>
          </div>
        )}

        {msg.step === "folder" && (
          <div className="font-ai">
            <p className="mb-3 text-[13px] text-gray-100 sm:text-sm">
              Project{" "}
              <span className="font-semibold text-white">
                {msg.projectName}
              </span>{" "}
              siap dibuat. Pilih folder target:
            </p>
            {!isElectron ? (
              <div className="text-[11px] text-amber-400">
                ⚠️ Butuh desktop app. Buka lewat Electron untuk aktifkan fitur ini.
              </div>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onPickFolder(
                    msg.id,
                    msg.framework || "",
                    msg.projectName || ""
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2.5 text-xs font-medium text-gray-900 transition hover:bg-gray-200"
              >
                <FolderOpen size={13} />
                Pilih Folder Target
              </button>
            )}
          </div>
        )}

        {msg.step === "generating" && (
          <div className="font-ai">
            <div className="mb-2 flex items-center gap-2 text-[13px] text-gray-100 sm:text-sm">
              <Loader2 size={14} className="animate-spin text-emerald-400" />
              <span>
                Generating{" "}
                <span className="font-semibold text-white">
                  {msg.projectName}
                </span>
                ...
              </span>
            </div>
            <div className="max-h-[300px] overflow-auto rounded-lg border border-white/20 bg-black/50 p-3 font-mono text-[10px] leading-relaxed text-gray-300">
              {msg.logs.map((line, i) => (
                <div key={i} className="whitespace-pre-wrap break-all">
                  {line}
                </div>
              ))}
            </div>
          </div>
        )}

        {msg.step === "done" && msg.framework === "plain-html" && (
          <div className="font-ai">
            <div className="mb-3 flex items-start gap-2">
              <CheckCircle2
                size={16}
                className="mt-0.5 shrink-0 text-emerald-400"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-emerald-300">
                  Project &quot;{msg.projectName}&quot; sedang dibuat
                </p>
                <p className="mt-0.5 text-[11px] text-emerald-400/70">
                  AI menulis HTML + CSS. File akan muncul sebagai draft di bawah — auto-save ke Notebook.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => window.location.assign("/notebook")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[11px] font-medium text-gray-900 transition hover:bg-gray-200"
              >
                <BookOpen size={12} />
                Buka Notebook
              </button>
            </div>
          </div>
        )}

        {msg.step === "done" && msg.framework !== "plain-html" && (
          <div className="font-ai">
            <div className="mb-3 flex items-start gap-2">
              <CheckCircle2
                size={16}
                className="mt-0.5 shrink-0 text-emerald-400"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-emerald-300">
                  Project berhasil dibuat!
                </p>
                <p className="mt-0.5 text-[11px] text-emerald-400/70">
                  <span className="font-semibold text-white">{msg.projectName}</span>
                  {msg.importSummary && (
                    <>
                      {" "}
                      · {msg.importSummary.success} file diimport ke Notebook
                      {msg.importSummary.failed > 0 &&
                        ` (${msg.importSummary.failed} gagal)`}
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  window.electronAPI?.openInVSCode(msg.projectPath || "")
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/40 px-3 py-2 text-[11px] font-medium text-gray-200 transition hover:bg-white/10"
              >
                <Code2 size={12} />
                Buka VSCode
              </button>
              <button
                type="button"
                onClick={() =>
                  window.electronAPI?.openInTerminal(msg.projectPath || "")
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/40 px-3 py-2 text-[11px] font-medium text-gray-200 transition hover:bg-white/10"
              >
                <Terminal size={12} />
                Buka Terminal
              </button>
              <button
                type="button"
                onClick={() => window.location.assign("/notebook")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[11px] font-medium text-gray-900 transition hover:bg-gray-200"
              >
                <BookOpen size={12} />
                Buka Notebook
              </button>
            </div>
          </div>
        )}

        {msg.step === "error" && (
          <div className="font-ai">
            <div className="flex items-start gap-2">
              <XCircle size={16} className="mt-0.5 shrink-0 text-red-400" />
              <div>
                <p className="text-[13px] font-semibold text-red-300">
                  Generate gagal
                </p>
                <p className="mt-0.5 text-[11px] text-red-400/80">
                  {msg.errorText}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   SUMMARY BLOCK
   ============================================================ */
type SummaryMsg = Extract<ChatMessage, { role: "assistant"; scope: "summary" }>;

function SummaryBlock({
  msg,
  summaryDoneMap,
  onSetSummaryDone,
}: MessageRendererProps & { msg: SummaryMsg }) {
  const j = msg.journal;

  return (
    <div className="mb-5 flex items-start gap-2.5 sm:mb-6 sm:gap-3">
      <AIAvatar size="md" animated={msg.loading} />

      <div className="min-w-0 flex-1 overflow-hidden pt-0.5">
        {msg.loading && (
          <div className="font-ai flex items-center gap-2 text-[13px] text-gray-400 sm:text-sm">
            <Loader2 size={14} className="animate-spin" />
            <span>Membuat ringkasan...</span>
          </div>
        )}

        {!msg.loading && msg.error && (
          <p className="font-ai text-[13px] text-red-400 sm:text-sm">
            {msg.error}
          </p>
        )}

        {!msg.loading && !msg.error && (
          <div className="font-ai text-[13px] leading-relaxed text-gray-100 sm:text-sm">
            <p className="mb-2 font-semibold text-white">{j.title}</p>

            <p className="text-gray-300">
              <TypewriterText
                text={msg.summary}
                speed={10}
                startDelay={150}
                showCursor={true}
                onComplete={() => onSetSummaryDone(msg.id)}
              />
            </p>

            {summaryDoneMap[msg.id] && (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <p className="text-[11px] text-gray-400">
                  {j.authors.slice(0, 2).join(", ") || "Anonim"}
                  {j.year ? ` · ${j.year}` : ""}
                  {j.citations > 0 ? ` · ${j.citations} kutipan` : ""}
                </p>

                {j.url ? (
                  <a
                    href={j.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/30 px-3 py-1.5 text-[11px] font-semibold text-gray-200 backdrop-blur-md transition-all hover:border-white/40 hover:bg-white hover:text-gray-900"
                  >
                    <ArrowUpRight size={12} strokeWidth={2.5} />
                    Buka Sumber
                  </a>
                ) : j.doi ? (
                  <a
                    href={`https://doi.org/${j.doi}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/30 px-3 py-1.5 text-[11px] font-semibold text-gray-200 backdrop-blur-md transition-all hover:border-white/40 hover:bg-white hover:text-gray-900"
                  >
                    <ArrowUpRight size={12} strokeWidth={2.5} />
                    Buka via DOI
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-gray-400">
                    Sumber tidak tersedia
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   SEARCH BLOCK
   ============================================================ */
type SearchMsg = Extract<
  ChatMessage,
  { role: "assistant"; scope: "jurnal" | "orang" }
>;

function SearchBlock({
  msg,
  savedIds,
  connectionsSet,
  pendingSet,
  onToggleSave,
  onSummarize,
  onRetrySearch,
  onOpenUser,
}: MessageRendererProps & { msg: SearchMsg }) {
  const initialCount =
    msg.scope === "jurnal" && msg.limit ? msg.limit : PAGE_SIZE;
  const showMoreCount = initialCount;

  return (
    <div className="mb-5 flex items-start gap-2.5 sm:mb-6 sm:gap-3">
      <AIAvatar size="md" animated={msg.loading} />

      <div className="min-w-0 flex-1 overflow-hidden pt-0.5">
        {msg.loading && (
          <div className="font-ai flex items-center gap-2 text-[13px] text-gray-400 sm:text-sm">
            <Loader2 size={14} className="animate-spin" />
            <span>
              {msg.scope === "jurnal"
                ? "Mencari di Crossref..."
                : "Mencari orang..."}
            </span>
          </div>
        )}

        {!msg.loading && msg.error && (
          <div className="font-ai flex items-start gap-2">
            <AlertCircle size={14} className="mt-0.5 shrink-0 text-red-400" />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-red-400">
                Gagal memuat
              </p>
              <p className="mt-0.5 text-[11px] text-gray-400">{msg.error}</p>
              <button
                type="button"
                onClick={() => onRetrySearch(msg.query, msg.scope)}
                className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-gray-400 underline-offset-2 hover:text-white hover:underline"
              >
                <RefreshCw size={10} />
                Coba lagi
              </button>
            </div>
          </div>
        )}

        {!msg.loading &&
          !msg.error &&
          msg.scope === "jurnal" &&
          msg.journals.length > 0 && (
            <div className="font-ai text-[13px] leading-relaxed text-gray-100 sm:text-sm">
              <p className="mb-3 text-gray-300">
                {msg.journals.length === 1
                  ? "Ini yang menurutku paling relevan:"
                  : `Ini ${Math.min(
                      showMoreCount,
                      msg.journals.length
                    )} yang menurutku paling relevan:`}
              </p>

              <div className="space-y-3">
                {sortByTab(msg.journals)
                  .slice(0, showMoreCount)
                  .map((j, idx) => (
                    <JournalInlineItem
                      key={j.id}
                      journal={j}
                      index={idx + 1}
                      onOpen={() => onSummarize(j)}
                      isSaved={savedIds.has(j.id)}
                      onToggleSave={() => onToggleSave(j)}
                    />
                  ))}
              </div>

              {msg.journals.length > showMoreCount && (
                <p className="mt-3 text-[12px] italic text-gray-400">
                  Masih ada {msg.journals.length - showMoreCount} lagi — kalau
                  mau lihat semuanya, bilang aja.
                </p>
              )}
            </div>
          )}

        {!msg.loading &&
          !msg.error &&
          msg.scope === "orang" &&
          msg.users.length > 0 && (
            <div className="font-ai text-[13px] leading-relaxed text-gray-100 sm:text-sm">
              <p className="mb-3 text-gray-300">
                Ini {Math.min(showMoreCount, msg.users.length)} yang kutemukan:
              </p>

              <div className="space-y-1">
                {msg.users.slice(0, showMoreCount).map((u) => (
                  <UserListItem
                    key={u.id}
                    user={u}
                    isConnected={connectionsSet.has(u.id)}
                    isPending={pendingSet.has(u.id)}
                    onOpen={() => onOpenUser(u)}
                  />
                ))}
              </div>

              {msg.users.length > showMoreCount && (
                <p className="mt-3 text-[12px] italic text-gray-400">
                  Masih ada {msg.users.length - showMoreCount} lagi.
                </p>
              )}
            </div>
          )}

        {!msg.loading &&
          !msg.error &&
          ((msg.scope === "jurnal" && msg.journals.length === 0) ||
            (msg.scope === "orang" && msg.users.length === 0)) && (
            <div className="font-ai text-[13px] leading-relaxed text-gray-100 sm:text-sm">
              <p className="text-gray-300">
                Hmm, tidak ada hasil untuk{" "}
                <span className="font-semibold text-white">
                  &ldquo;{msg.query}&rdquo;
                </span>
                . Coba kata kunci lain atau yang lebih umum ya.
              </p>
            </div>
          )}
      </div>
    </div>
  );
}

/* ============================================================
   HISTORY PANEL
   ============================================================ */
type HistorySession = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
};

export function HistoryPanel({
  open,
  onClose,
  sessions,
  currentId,
  onSelect,
  onDelete,
  onNew,
}: {
  open: boolean;
  onClose: () => void;
  sessions: HistorySession[];
  currentId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onNew: () => void;
}) {
  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-[90]" onClick={onClose} aria-hidden />

      <div className="fixed left-2 top-[60px] z-[91] flex max-h-[65vh] w-[280px] flex-col overflow-hidden rounded-xl border border-white/20 bg-[#1C1F26] shadow-2xl sm:left-4 sm:top-[68px]">
        <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
          <MessageSquare size={12} className="shrink-0 text-gray-400" />
          <span className="truncate text-[12px] font-semibold text-white">
            Riwayat Chat
          </span>
          <button
            type="button"
            onClick={() => {
              onNew();
              onClose();
            }}
            className="ml-auto flex h-6 items-center gap-1 rounded-md bg-white px-2 text-[10px] font-semibold text-gray-900 transition hover:bg-gray-200"
            title="Percakapan baru"
          >
            <PlusIcon size={10} strokeWidth={2.5} />
            Baru
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-1.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {sessions.length === 0 ? (
            <p className="px-3 py-6 text-center text-[11px] italic text-gray-400">
              Belum ada riwayat
            </p>
          ) : (
            <div className="space-y-0.5">
              {sessions.map((s) => {
                const active = s.id === currentId;
                return (
                  <div
                    key={s.id}
                    className={`group flex items-center gap-1 rounded-md px-2.5 py-2 transition-colors ${
                      active ? "bg-white/10" : "hover:bg-white/5"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(s.id);
                        onClose();
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p
                        className={`truncate text-[12px] font-medium leading-tight ${
                          active ? "text-white" : "text-gray-200"
                        }`}
                      >
                        {s.title}
                      </p>
                      <p className="mt-0.5 text-[10px] leading-none text-gray-500">
                        {formatRelativeTime(s.updatedAt)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm("Hapus percakapan ini?")) {
                          onDelete(s.id);
                        }
                      }}
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-gray-500 opacity-0 transition-opacity hover:bg-white/20 hover:text-red-400 group-hover:opacity-100"
                      aria-label="Hapus"
                    >
                      <Trash2 size={10} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}