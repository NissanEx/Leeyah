"use client";

import { useState, type RefObject } from "react";
import {
  Search,
  Plus,
  Send,
  Loader2,
  Star,
  Reply,
  Forward,
  Printer,
  Trash2,
  MoreVertical,
  Archive,
  Info,
  ArrowLeft,
  Paperclip,
  FileText,
  File,
  Download,
  X,
  Mail,
  MailOpen,
  Inbox as InboxIcon,
  Send as SendIcon,
  Image as ImageIcon,
  Upload,
  Code,
  Presentation,
  Bold,
  Italic,
  Underline,
  AlignLeft,
  List,
  ListOrdered,
  Link as LinkIcon,
  Smile,
} from "lucide-react";
import {
  type Letter,
  type Attachment,
  type UserOption,
  type NoteOption,
  type Tab,
  formatTime,
  formatTimeWithAgo,
  formatBytes,
  noteTypeLabel,
  ACCEPTED_FILE_TYPES,
} from "./_types";

/* ============================================================
   HELPER — Download via anchor + Supabase ?download=
   ============================================================ */
function buildDownloadUrl(url: string, filename: string): string {
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}download=${encodeURIComponent(filename)}`;
}

function triggerDownload(url: string, filename: string) {
  const downloadUrl = buildDownloadUrl(url, filename);
  const a = document.createElement("a");
  a.href = downloadUrl;
  a.download = filename;
  a.rel = "noopener noreferrer";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/* ============================================================
   HELPER — Buka note attachment (code → Notepad, lainnya → detail)
   ============================================================ */
function openNoteAttachment(noteId: string, noteType: "word" | "ppt" | "code") {
  if (noteType === "code") {
    sessionStorage.setItem("open_code_note_after_load", noteId);
    window.location.href = "/notebook";
  } else {
    window.location.href = `/notebook/detail/${noteId}`;
  }
}

/* ============================================================
   1. LETTER LIST
   ============================================================ */
export function LetterList({
  letters,
  loading,
  tab,
  onTabChange,
  search,
  onSearchChange,
  selectedId,
  onSelect,
  onCompose,
  onToggleStar,
  unreadCount,
  filteredLetters,
  mobileView,
}: {
  letters: Letter[];
  loading: boolean;
  tab: Tab;
  onTabChange: (t: Tab) => void;
  search: string;
  onSearchChange: (s: string) => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onCompose: () => void;
  onToggleStar: (id: string) => void;
  unreadCount: number;
  filteredLetters: Letter[];
  mobileView: "list" | "detail";
}) {
  const tabs = [
    { id: "masuk" as const, label: "Inbox", icon: InboxIcon },
    { id: "terkirim" as const, label: "Sent", icon: SendIcon },
    { id: "semua" as const, label: "All", icon: Mail },
  ];

  return (
    <aside
      className={`${
        mobileView === "detail" ? "hidden" : "flex"
      } h-full w-full shrink-0 flex-col border-r border-gray-200 bg-white md:flex md:w-[340px] lg:w-[380px]`}
    >
      {/* Header */}
      <div className="shrink-0 border-b border-gray-100 px-4 pt-4 pb-2">
        <div className="mb-3 flex items-center justify-between">
          <h1 className="text-base font-semibold tracking-tight text-gray-900">
            Inbox
          </h1>
          <button
            type="button"
            onClick={onCompose}
            aria-label="Tulis surat baru"
            className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
          >
            <Plus size={15} />
          </button>
        </div>

        {/* Tabs */}
        <div className="mb-3 flex gap-0.5 border-b border-gray-100">
          {tabs.map((t) => {
            const isActive = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onTabChange(t.id)}
                className={`relative px-3 py-2 text-[12px] font-medium transition-colors ${
                  isActive
                    ? "text-gray-900"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {t.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-gray-900" />
                )}
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="relative">
          <Search
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search"
            className="w-full rounded-md border border-gray-200 bg-gray-50 py-2 pl-8 pr-3 text-[12px] text-gray-900 placeholder-gray-400 outline-none transition-colors focus:border-gray-400 focus:bg-white"
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto [scrollbar-width:thin]">
        {loading && (
          <div className="flex justify-center py-10">
            <Loader2 size={18} className="animate-spin text-gray-400" />
          </div>
        )}

        {!loading && filteredLetters.length === 0 && (
          <div className="px-5 py-12 text-center">
            <Mail size={28} className="mx-auto mb-3 text-gray-300" />
            <p className="text-[12px] text-gray-500">
              {tab === "masuk"
                ? "Belum ada surat masuk"
                : tab === "terkirim"
                ? "Belum ada surat terkirim"
                : "Belum ada surat"}
            </p>
          </div>
        )}

        {!loading &&
          filteredLetters.map((l) => {
            const isActive = l.id === selectedId;
            const isUnread = !l.isMine && !l.readAt;
            const otherName = l.isMine ? l.receiverName : l.senderName;
            const otherInitials = l.isMine
              ? l.receiverInitials
              : l.senderInitials;
            const otherAvatar = l.isMine ? l.receiverAvatar : l.senderAvatar;
            const preview = (l.content || "").slice(0, 80).replace(/\n/g, " ");

            return (
              <div
                key={l.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelect(l.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(l.id);
                  }
                }}
                className={`group flex w-full cursor-pointer items-start gap-3 border-b border-gray-100 px-4 py-3 text-left outline-none transition-colors focus-visible:bg-gray-50 ${
                  isActive ? "bg-gray-100" : "hover:bg-gray-50"
                }`}
              >
                {/* Avatar */}
                <div className="relative shrink-0 pt-0.5">
                  {otherAvatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={otherAvatar}
                      alt={otherName}
                      className="h-8 w-8 rounded-full object-cover ring-1 ring-gray-200"
                    />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-gray-700 to-gray-900 text-[10px] font-bold text-white ring-1 ring-gray-200">
                      {otherInitials}
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1">
                  <div className="mb-0.5 flex items-baseline justify-between gap-2">
                    <p
                      className={`truncate text-[12.5px] ${
                        isUnread
                          ? "font-bold text-gray-900"
                          : "font-medium text-gray-700"
                      }`}
                    >
                      {l.isMine ? `Ke: ${otherName}` : otherName}
                    </p>
                    <span className="shrink-0 text-[10px] text-gray-400">
                      {formatTime(l.createdAt)}
                    </span>
                  </div>

                  <p
                    className={`truncate text-[12px] ${
                      isUnread ? "font-semibold text-gray-900" : "text-gray-700"
                    }`}
                  >
                    {l.subject || "(tanpa subjek)"}
                  </p>

                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-gray-500">
                    {preview}
                  </p>

                  {l.event === "attachment" &&
                    Array.isArray(l.payload?.attachments) &&
                    l.payload.attachments.length > 0 && (
                      <div className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-gray-500">
                        <Paperclip size={9} />
                        {l.payload.attachments.length} lampiran
                      </div>
                    )}
                </div>

                {/* Star button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleStar(l.id);
                  }}
                  className={`shrink-0 self-start p-1 transition-colors ${
                    l.starred
                      ? "text-amber-500"
                      : "text-gray-300 opacity-0 group-hover:opacity-100 hover:text-amber-500"
                  }`}
                  aria-label="Star"
                >
                  <Star size={13} fill={l.starred ? "currentColor" : "none"} />
                </button>
              </div>
            );
          })}
      </div>
    </aside>
  );
}

/* ============================================================
   2. LETTER VIEW
   ============================================================ */
export function LetterView({
  selected,
  draft,
  onDraftChange,
  onQuickReply,
  onToggleStar,
  sending,
  myName,
  onBack,
  currentIndex,
  totalCount,
  mobileView,
}: {
  selected: Letter | null;
  draft: string;
  onDraftChange: (v: string) => void;
  onQuickReply: () => void;
  onToggleStar: (id: string) => void;
  sending: boolean;
  myName: string;
  onBack: () => void;
  currentIndex: number;
  totalCount: number;
  mobileView: "list" | "detail";
}) {
  if (!selected) {
    return (
      <main
        className={`${
          mobileView === "list" ? "hidden" : "flex"
        } h-full flex-1 flex-col items-center justify-center bg-white text-center md:flex`}
      >
        <MailOpen size={44} className="mb-3 text-gray-300" />
        <p className="text-[13px] text-gray-500">Pilih surat untuk membaca</p>
      </main>
    );
  }

  const attachments: Attachment[] =
    selected.event === "attachment" &&
    Array.isArray(selected.payload?.attachments)
      ? selected.payload.attachments
      : [];

  const otherName = selected.isMine
    ? selected.receiverName
    : selected.senderName;
  const otherInitials = selected.isMine
    ? selected.receiverInitials
    : selected.senderInitials;
  const otherAvatar = selected.isMine
    ? selected.receiverAvatar
    : selected.senderAvatar;
  const otherEmail = selected.isMine
    ? selected.receiverEmail
    : selected.senderEmail;

  const handleDownloadAll = () => {
    const fileAttachments = attachments.filter(
      (att) => att.kind === "file"
    ) as Array<{ kind: "file"; url: string; name: string }>;

    fileAttachments.forEach((att, i) => {
      setTimeout(() => {
        triggerDownload(att.url, att.name);
      }, i * 400);
    });
  };

  return (
    <main
      className={`${
        mobileView === "list" ? "hidden" : "flex"
      } h-full flex-1 flex-col overflow-hidden bg-white md:flex`}
    >
      {/* Top action bar */}
      <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-3 py-2">
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={onBack}
            className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 md:hidden"
            aria-label="Back"
          >
            <ArrowLeft size={15} />
          </button>
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
            aria-label="Info"
          >
            <Info size={14} />
          </button>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-gray-500">
          <span>
            {currentIndex + 1} of {totalCount}
          </span>
        </div>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
            aria-label="Archive"
          >
            <Archive size={14} />
          </button>
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
            aria-label="More"
          >
            <MoreVertical size={14} />
          </button>
        </div>
      </div>

      {/* Body scroll */}
      <div className="flex-1 overflow-y-auto [scrollbar-width:thin]">
        <div className="w-full px-6 py-5 sm:px-10 lg:px-16 xl:px-20">
          {/* Sender header */}
          <div className="mb-5 flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              {otherAvatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={otherAvatar}
                  alt={otherName}
                  className="h-11 w-11 shrink-0 rounded-full object-cover ring-1 ring-gray-200"
                />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gray-700 to-gray-900 text-sm font-bold text-white ring-1 ring-gray-200">
                  {otherInitials}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-semibold text-gray-900">
                  {otherName}
                </p>
                <p className="truncate text-[11.5px] text-gray-500">
                  {otherEmail}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <span className="hidden text-[10.5px] text-gray-500 sm:inline">
                {formatTimeWithAgo(selected.createdAt)}
              </span>
              <button
                type="button"
                onClick={() => onToggleStar(selected.id)}
                className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                  selected.starred
                    ? "text-amber-500"
                    : "text-gray-400 hover:bg-gray-100 hover:text-amber-500"
                }`}
                aria-label="Star"
              >
                <Star
                  size={13}
                  fill={selected.starred ? "currentColor" : "none"}
                />
              </button>
              <button
                type="button"
                className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-900"
                aria-label="Reply"
              >
                <Reply size={13} />
              </button>
              <button
                type="button"
                className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-900"
                aria-label="More"
              >
                <MoreVertical size={13} />
              </button>
            </div>
          </div>

          {/* Timestamp mobile */}
          <p className="mb-4 text-[10.5px] text-gray-500 sm:hidden">
            {formatTimeWithAgo(selected.createdAt)}
          </p>

          {/* Subject */}
          <h1 className="mb-5 text-[20px] font-bold leading-tight tracking-tight text-gray-900 sm:text-[22px]">
            {selected.subject || "(tanpa subjek)"}
          </h1>

          {/* Body */}
          {selected.content && (
            <div className="mb-6 whitespace-pre-wrap break-words text-[13.5px] leading-[1.7] text-gray-700">
              {selected.content}
            </div>
          )}

          {/* Legacy note_share */}
          {selected.event === "note_share" && selected.payload && (
            <div className="mb-6 rounded-lg border border-gray-200 bg-gray-50 p-3">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-gray-500">
                Lampiran
              </p>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-gray-500 ring-1 ring-gray-200">
                  <FileText size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-medium text-gray-900">
                    {selected.payload.noteTitle || "Catatan"}
                  </p>
                  <p className="text-[10px] text-gray-500">Leeyah Note</p>
                </div>
              </div>
            </div>
          )}

          {/* Image */}
          {selected.event === "image" && selected.payload?.imageDataUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={selected.payload.imageDataUrl}
              alt=""
              className="mb-6 max-h-96 rounded-lg border border-gray-200"
            />
          )}

          {/* Attachments */}
          {attachments.length > 0 && (
            <div className="mb-6">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-[12.5px] font-medium text-gray-900">
                  {attachments.length} Attachment
                  {attachments.length > 1 ? "s" : ""}
                </p>
                <button
                  type="button"
                  onClick={handleDownloadAll}
                  className="text-[11.5px] font-medium text-blue-600 transition-colors hover:text-blue-700"
                >
                  Download All
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {attachments.map((att, idx) => {
                  if (att.kind === "note") {
                    const isCode = att.noteType === "code";
                    return (
                      <button
                        key={`${att.id}-${idx}`}
                        type="button"
                        onClick={() =>
                          openNoteAttachment(att.noteId, att.noteType)
                        }
                        className="group flex w-full items-center gap-3 rounded-lg border border-gray-200 bg-white p-3 text-left transition-colors hover:border-gray-300 hover:bg-gray-50"
                      >
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                            att.noteType === "code"
                              ? "bg-blue-50 text-blue-600"
                              : att.noteType === "ppt"
                              ? "bg-orange-50 text-orange-600"
                              : "bg-emerald-50 text-emerald-600"
                          }`}
                        >
                          {att.noteType === "code" ? (
                            <Code size={18} strokeWidth={2.5} />
                          ) : att.noteType === "ppt" ? (
                            <Presentation size={18} />
                          ) : (
                            <FileText size={18} />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] font-medium text-gray-900">
                            {att.name}
                          </p>
                          <p
                            className={`truncate text-[10px] ${
                              isCode ? "text-blue-600" : "text-gray-500"
                            }`}
                          >
                            {isCode
                              ? "Kode Leeyah · Buka di Notepad"
                              : `${noteTypeLabel(att.noteType)} · Leeyah`}
                          </p>
                        </div>
                        {isCode && (
                          <span className="shrink-0 rounded-md bg-blue-50 px-1.5 py-0.5 text-[9px] font-medium text-blue-600">
                            Notepad
                          </span>
                        )}
                      </button>
                    );
                  }

                  return (
                    <a
                      key={`${att.id}-${idx}`}
                      href={buildDownloadUrl(att.url, att.name)}
                      download={att.name}
                      rel="noopener noreferrer"
                      className="group flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-3 transition-colors hover:border-gray-300 hover:bg-gray-50"
                    >
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                          att.type?.startsWith("image/")
                            ? "bg-violet-50 text-violet-600"
                            : att.type?.includes("pdf")
                            ? "bg-red-50 text-red-600"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {att.type?.startsWith("image/") ? (
                          <ImageIcon size={18} />
                        ) : (
                          <FileText size={18} />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-medium text-gray-900">
                          {att.name}
                        </p>
                        <p className="truncate text-[10px] text-gray-500">
                          {formatBytes(att.size)} · Klik untuk download
                        </p>
                      </div>
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-gray-500 transition-colors group-hover:bg-gray-100 group-hover:text-gray-900"
                        aria-hidden
                      >
                        <Download size={14} />
                      </span>
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {/* Reply composer */}
          <div className="mt-8 rounded-xl border border-gray-200 bg-gray-50 p-3">
            <div className="mb-2 flex items-center gap-2 border-b border-gray-200 pb-2">
              <Reply size={12} className="shrink-0 text-gray-400" />
              <span className="text-[11px] text-gray-500">To:</span>
              <span className="flex items-center gap-1.5 rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-gray-700 ring-1 ring-gray-200">
                {otherName}
                <X size={10} className="text-gray-400" />
              </span>
            </div>

            <div className="mb-2 flex items-center gap-0.5 overflow-x-auto border-b border-gray-200 pb-2 [scrollbar-width:none]">
              {[
                Bold,
                Italic,
                Underline,
                AlignLeft,
                List,
                ListOrdered,
                LinkIcon,
                Smile,
              ].map((Icon, i) => (
                <button
                  key={i}
                  type="button"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-200 hover:text-gray-900"
                >
                  <Icon size={13} />
                </button>
              ))}
            </div>

            <textarea
              value={draft}
              onChange={(e) => onDraftChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  onQuickReply();
                }
              }}
              placeholder="Tulis balasan..."
              rows={4}
              className="w-full resize-none bg-transparent px-1 text-[13px] leading-relaxed text-gray-900 placeholder-gray-400 outline-none"
            />

            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-200 hover:text-gray-900"
                  aria-label="Attach"
                >
                  <Paperclip size={14} />
                </button>
                <button
                  type="button"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-200 hover:text-gray-900"
                  aria-label="Link"
                >
                  <LinkIcon size={14} />
                </button>
              </div>

              <button
                type="button"
                onClick={onQuickReply}
                disabled={!draft.trim() || sending}
                className="flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {sending ? (
                  <>
                    <Loader2 size={12} className="animate-spin" />
                    <span className="hidden sm:inline">Sending...</span>
                  </>
                ) : (
                  <>
                    <span className="hidden sm:inline">Send now</span>
                    <Send size={12} />
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Bottom action bar */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 text-[11.5px] text-gray-500">
            <div className="flex items-center gap-4">
              <button
                type="button"
                className="flex items-center gap-1.5 transition-colors hover:text-gray-900"
              >
                <Reply size={13} />
                Reply
              </button>
              <button
                type="button"
                className="flex items-center gap-1.5 transition-colors hover:text-gray-900"
              >
                <Forward size={13} />
                Forward
              </button>
              <button
                type="button"
                className="flex items-center gap-1.5 transition-colors hover:text-gray-900"
              >
                <Printer size={13} />
                Print
              </button>
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                className="flex items-center gap-1.5 transition-colors hover:text-gray-900"
              >
                <Star size={13} />
                Starred
              </button>
              <button
                type="button"
                className="flex items-center gap-1.5 transition-colors hover:text-red-500"
              >
                <Trash2 size={13} />
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

/* ============================================================
   3. COMPOSE MODAL
   ============================================================ */
export function ComposeModal({
  open,
  onClose,
  composeTo,
  onComposeToChange,
  composeSearch,
  onComposeSearchChange,
  composeSubject,
  onComposeSubjectChange,
  composeBody,
  onComposeBodyChange,
  attachments,
  onRemoveAttachment,
  onUploadFiles,
  onAddNoteAttachment,
  fileInputRef,
  uploading,
  users,
  loadingUsers,
  notes,
  loadingNotes,
  sending,
  onSend,
}: {
  open: boolean;
  onClose: () => void;
  composeTo: string | null;
  onComposeToChange: (id: string | null, name?: string) => void;
  composeSearch: string;
  onComposeSearchChange: (s: string) => void;
  composeSubject: string;
  onComposeSubjectChange: (v: string) => void;
  composeBody: string;
  onComposeBodyChange: (v: string) => void;
  attachments: Attachment[];
  onRemoveAttachment: (att: Attachment) => void;
  onUploadFiles: (files: FileList | null) => void;
  onAddNoteAttachment: (note: NoteOption) => void;
  fileInputRef: RefObject<HTMLInputElement | null>;
  uploading: boolean;
  users: UserOption[];
  loadingUsers: boolean;
  notes: NoteOption[];
  loadingNotes: boolean;
  sending: boolean;
  onSend: () => void;
}) {
  const [pickTab, setPickTab] = useState<"file" | "notebook">("file");
  const [noteFilter, setNoteFilter] = useState<"all" | "word" | "ppt" | "code">(
    "all"
  );
  const [noteSearch, setNoteSearch] = useState("");

  if (!open) return null;

  const selectedUser = composeTo
    ? users.find((u) => u.id === composeTo)
    : null;

  const filteredUsers = users.filter((u) =>
    u.name.toLowerCase().includes(composeSearch.toLowerCase())
  );

  const filteredNotes = notes.filter((n) => {
    if (noteFilter !== "all" && n.type !== noteFilter) return false;
    if (noteSearch) {
      return n.title.toLowerCase().includes(noteSearch.toLowerCase());
    }
    return true;
  });

  const canSend =
    !!composeTo &&
    (composeBody.trim().length > 0 || attachments.length > 0) &&
    !sending;

  const getNoteIcon = (type: "word" | "ppt" | "code") => {
    if (type === "code") return Code;
    if (type === "ppt") return Presentation;
    return FileText;
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[80] bg-black/40 backdrop-blur-sm"
        onClick={() => !sending && onClose()}
      />
      <div className="fixed left-1/2 top-1/2 z-[90] flex max-h-[90vh] w-full max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl">
        <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-5 py-3">
          <h3 className="text-[14px] font-semibold text-gray-900">
            New Message
          </h3>
          <button
            type="button"
            onClick={() => !sending && onClose()}
            aria-label="Close"
            className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
          >
            <X size={15} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto [scrollbar-width:thin]">
          {/* To */}
          <div className="border-b border-gray-100 px-5 py-3">
            <div className="flex items-center gap-3">
              <span className="w-12 shrink-0 text-[12px] text-gray-500">
                To:
              </span>
              {selectedUser ? (
                <div className="flex items-center gap-2 rounded-md bg-gray-100 px-2 py-1">
                  {selectedUser.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedUser.avatar}
                      alt={selectedUser.name}
                      className="h-5 w-5 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-gray-900 text-[8px] font-bold text-white">
                      {selectedUser.initials}
                    </div>
                  )}
                  <span className="text-[12px] font-medium text-gray-900">
                    {selectedUser.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => onComposeToChange(null)}
                    className="flex h-4 w-4 items-center justify-center rounded text-gray-400 hover:text-gray-900"
                  >
                    <X size={10} />
                  </button>
                </div>
              ) : (
                <div className="relative flex-1">
                  <input
                    autoFocus
                    type="text"
                    value={composeSearch}
                    onChange={(e) => onComposeSearchChange(e.target.value)}
                    placeholder="Cari nama..."
                    className="w-full bg-transparent text-[13px] text-gray-900 placeholder-gray-400 outline-none"
                  />
                  {composeSearch && (
                    <div className="absolute left-0 right-0 top-full z-10 mt-2 max-h-60 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-xl">
                      {loadingUsers && (
                        <div className="flex justify-center py-4">
                          <Loader2
                            size={14}
                            className="animate-spin text-gray-400"
                          />
                        </div>
                      )}
                      {!loadingUsers && filteredUsers.length === 0 && (
                        <p className="px-4 py-4 text-center text-[11px] text-gray-500">
                          Tidak ditemukan
                        </p>
                      )}
                      {!loadingUsers &&
                        filteredUsers.slice(0, 6).map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => onComposeToChange(u.id, u.name)}
                            className="flex w-full items-center gap-2.5 border-b border-gray-100 px-4 py-2 text-left last:border-b-0 hover:bg-gray-50"
                          >
                            {u.avatar ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={u.avatar}
                                alt={u.name}
                                className="h-6 w-6 rounded-full object-cover"
                              />
                            ) : (
                              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-900 text-[9px] font-bold text-white">
                                {u.initials}
                              </div>
                            )}
                            <span className="truncate text-[12px] font-medium text-gray-900">
                              {u.name}
                            </span>
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Subject */}
          <div className="border-b border-gray-100 px-5 py-3">
            <div className="flex items-center gap-3">
              <span className="w-12 shrink-0 text-[12px] text-gray-500">
                Subject:
              </span>
              <input
                type="text"
                value={composeSubject}
                onChange={(e) => onComposeSubjectChange(e.target.value)}
                placeholder="Perihal surat..."
                className="flex-1 bg-transparent text-[13px] font-medium text-gray-900 placeholder-gray-400 outline-none"
              />
            </div>
          </div>

          {/* Body */}
          <div className="px-5 py-4">
            <textarea
              value={composeBody}
              onChange={(e) => onComposeBodyChange(e.target.value)}
              placeholder="Tulis isi surat..."
              rows={8}
              className="w-full resize-none bg-transparent text-[13px] leading-relaxed text-gray-900 placeholder-gray-400 outline-none"
              style={{ minHeight: 160 }}
            />
          </div>

          {/* Attachments */}
          <div className="border-t border-gray-100 px-5 py-4">
            <div className="mb-3 flex items-center justify-between">
              <label className="text-[11px] font-medium text-gray-600">
                Lampiran
                {attachments.length > 0 && ` (${attachments.length})`}
              </label>

              <div className="flex items-center gap-1 rounded-md border border-gray-200 bg-gray-50 p-0.5">
                <button
                  type="button"
                  onClick={() => setPickTab("file")}
                  className={`flex items-center gap-1 rounded px-2 py-1 text-[10.5px] font-medium transition-colors ${
                    pickTab === "file"
                      ? "bg-white text-gray-900 shadow-sm"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  <Upload size={10} />
                  Upload
                </button>
                <button
                  type="button"
                  onClick={() => setPickTab("notebook")}
                  className={`flex items-center gap-1 rounded px-2 py-1 text-[10.5px] font-medium transition-colors ${
                    pickTab === "notebook"
                      ? "bg-white text-gray-900 shadow-sm"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  <FileText size={10} />
                  Notebook
                </button>
              </div>
            </div>

            {pickTab === "file" ? (
              <>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading || sending}
                  className="flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-gray-300 bg-gray-50 py-5 transition-colors hover:border-gray-400 hover:bg-gray-100 disabled:opacity-50"
                >
                  {uploading ? (
                    <Loader2 size={16} className="animate-spin text-gray-500" />
                  ) : (
                    <Paperclip size={16} className="text-gray-500" />
                  )}
                  <p className="text-[11px] text-gray-600">
                    {uploading ? "Mengunggah..." : "Klik untuk unggah"}
                  </p>
                  <p className="text-[9px] text-gray-400">
                    PDF, DOCX, XLSX, ZIP · Max 10MB
                  </p>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept={ACCEPTED_FILE_TYPES}
                  onChange={(e) => onUploadFiles(e.target.files)}
                  className="hidden"
                />
              </>
            ) : (
              <div>
                <div className="mb-2 flex gap-1">
                  {(["all", "word", "ppt", "code"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setNoteFilter(f)}
                      className={`rounded px-2 py-1 text-[10px] font-medium transition-colors ${
                        noteFilter === f
                          ? "bg-gray-900 text-white"
                          : "text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                      }`}
                    >
                      {f === "all"
                        ? "Semua"
                        : f === "word"
                        ? "Word"
                        : f === "ppt"
                        ? "PPT"
                        : "Kode"}
                    </button>
                  ))}
                </div>

                <div className="relative mb-2">
                  <Search
                    size={11}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    value={noteSearch}
                    onChange={(e) => setNoteSearch(e.target.value)}
                    placeholder="Cari catatan..."
                    className="w-full rounded-md border border-gray-200 bg-gray-50 py-1.5 pl-7 pr-3 text-[11px] text-gray-900 placeholder-gray-400 outline-none focus:border-gray-400 focus:bg-white"
                  />
                </div>

                <div className="max-h-44 overflow-y-auto rounded-lg border border-gray-200 bg-white [scrollbar-width:thin]">
                  {loadingNotes && (
                    <div className="flex justify-center py-5">
                      <Loader2 size={14} className="animate-spin text-gray-400" />
                    </div>
                  )}
                  {!loadingNotes && filteredNotes.length === 0 && (
                    <p className="px-3 py-5 text-center text-[11px] text-gray-500">
                      {notes.length === 0
                        ? "Belum ada catatan"
                        : "Tidak ditemukan"}
                    </p>
                  )}
                  {!loadingNotes &&
                    filteredNotes.slice(0, 30).map((n) => {
                      const alreadyAdded = attachments.some(
                        (a) => a.kind === "note" && a.noteId === n.id
                      );
                      const Icon = getNoteIcon(n.type);
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => onAddNoteAttachment(n)}
                          disabled={alreadyAdded}
                          className={`flex w-full items-center gap-2.5 border-b border-gray-100 px-3 py-2 text-left last:border-b-0 transition-colors ${
                            alreadyAdded
                              ? "cursor-not-allowed opacity-40"
                              : "hover:bg-gray-50"
                          }`}
                        >
                          <div
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                              n.type === "code"
                                ? "bg-blue-50 text-blue-600"
                                : n.type === "ppt"
                                ? "bg-orange-50 text-orange-600"
                                : "bg-gray-100 text-gray-500"
                            }`}
                          >
                            <Icon
                              size={13}
                              strokeWidth={n.type === "code" ? 2.5 : 1.8}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[11px] font-medium text-gray-900">
                              {n.title}
                            </p>
                            <p
                              className={`truncate text-[9px] ${
                                n.type === "code"
                                  ? "text-blue-600"
                                  : n.type === "ppt"
                                  ? "text-orange-600"
                                  : "text-gray-500"
                              }`}
                            >
                              {noteTypeLabel(n.type)}
                            </p>
                          </div>
                          {alreadyAdded ? (
                            <span className="shrink-0 text-[9px] text-emerald-600">
                              ✓
                            </span>
                          ) : (
                            <Plus size={11} className="shrink-0 text-gray-400" />
                          )}
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

            {attachments.length > 0 && (
              <div className="mt-3 space-y-2">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 p-2.5"
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        att.kind === "note" && att.noteType === "code"
                          ? "bg-blue-50 text-blue-600"
                          : att.kind === "note" && att.noteType === "ppt"
                          ? "bg-orange-50 text-orange-600"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {att.kind === "file" ? (
                        att.type.startsWith("image/") ? (
                          <ImageIcon size={16} />
                        ) : (
                          <FileText size={16} />
                        )
                      ) : att.noteType === "code" ? (
                        <Code size={16} strokeWidth={2.5} />
                      ) : att.noteType === "ppt" ? (
                        <Presentation size={16} />
                      ) : (
                        <FileText size={16} />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-medium text-gray-900">
                        {att.name}
                      </p>
                      <p className="text-[10px] text-gray-500">
                        {att.kind === "file"
                          ? formatBytes(att.size)
                          : noteTypeLabel(att.noteType) + " · Leeyah"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveAttachment(att)}
                      disabled={sending}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-gray-100 bg-gray-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            className="text-[12px] font-medium text-gray-500 transition-colors hover:text-gray-900 disabled:opacity-50"
          >
            Discard
          </button>
          <button
            type="button"
            onClick={onSend}
            disabled={!canSend}
            className="flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {sending ? (
              <>
                <Loader2 size={12} className="animate-spin" />
                Sending...
              </>
            ) : (
              <>
                Send
                <Send size={12} />
              </>
            )}
          </button>
        </div>
      </div>
    </>
  );
}