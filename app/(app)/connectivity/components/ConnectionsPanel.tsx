"use client";

import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Loader2,
  MessageCircle,
  Send,
  X,
  Video,
  Share2,
  FileText,
  Folder as FolderIcon,
  Code,
  Presentation,
  Paperclip,
} from "lucide-react";
import {
  getAcceptedConnections,
  getMessages,
  sendMessage,
  markMessagesAsRead,
  sendNoteShare,
  sendFolderShare,
  ensureConnection,
  addNoteCollaborator,
  type ConnectedUser,
  type Message,
} from "@/lib/connectivity";
import { OPEN_CODE_PANEL_EVENT } from "./CodeViewerPanel";
import { getNotes, type Note } from "@/lib/notebook";
import VideoCallModal from "./VideoCallModal";
import NoteShareModal from "./NoteShareModal";

/* ============================================================
   SHARED NOTE DETECTION
   ============================================================ */
const CODE_EXTS = [
  ".py", ".js", ".ts", ".jsx", ".tsx",
  ".html", ".css", ".json", ".sql", ".sh", ".md",
  ".txt", ".log", ".env", ".yml", ".yaml", ".toml", ".ini", ".conf",
];

function isSharedCodeNote(title: string): boolean {
  const lower = (title || "").toLowerCase();
  const last = lower.split("/").pop() || lower;
  return CODE_EXTS.some((ext) => last.endsWith(ext));
}

function isSharedPptNote(title: string): boolean {
  const lower = (title || "").toLowerCase();
  return lower.endsWith(".pptx") || lower.endsWith(".ppt");
}

type Props = {
  isOpen: boolean;
  onClose: () => void;
  currentUserId: string | null;
  refreshKey?: number;
};

/* ============================================================
   AVATAR & HELPERS
   ============================================================ */
function Avatar({ name, initials, avatarUrl, size = 32, className = "" }: any) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        style={{ width: size, height: size }}
        className={`shrink-0 rounded-full object-cover ring-1 ring-white/20 ${className}`}
        draggable={false}
      />
    );
  }
  return (
    <div
      style={{ width: size, height: size }}
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gray-700 to-gray-900 font-bold text-white ring-1 ring-white/20 ${className}`}
    >
      <span style={{ fontSize: Math.max(9, size * 0.36) }}>{initials}</span>
    </div>
  );
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (d.toDateString() === today.toDateString()) return "Hari ini";
  if (d.toDateString() === yesterday.toDateString()) return "Kemarin";

  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/* ============================================================
   COMPONENT
   ============================================================ */
export default function ConnectionsPanel({
  isOpen,
  onClose,
  currentUserId,
  refreshKey = 0,
}: Props) {
  const supabase = createClient();
  const router = useRouter();

  const [connections, setConnections] = useState<ConnectedUser[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [activeUserId, setActiveUserId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);

  /* Modals */
  const [callOpen, setCallOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [folders, setFolders] = useState<string[]>([]);
  const [notesLoading, setNotesLoading] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastTypingSentRef = useRef<number>(0);
  const otherTypingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  /* LOAD CONNECTIONS */
  useEffect(() => {
    if (!isOpen || !currentUserId) return;
    let cancelled = false;
    const run = async () => {
      setLoadingList(true);
      try {
        const list = await getAcceptedConnections();
        if (!cancelled) setConnections(list);
      } catch (err) { console.error(err); } 
      finally { if (!cancelled) setLoadingList(false); }
    };
    run();
    return () => { cancelled = true; };
  }, [isOpen, currentUserId, refreshKey]);

  /* LOAD MESSAGES */
  useEffect(() => {
    if (!activeUserId) { setMessages([]); setOtherTyping(false); return; }
    let cancelled = false;
    const run = async () => {
      setLoadingMessages(true);
      try {
        const msgs = await getMessages(activeUserId);
        if (!cancelled) { setMessages(msgs); markMessagesAsRead(activeUserId).catch(() => {}); }
      } catch (err) { console.error(err); } 
      finally { if (!cancelled) setLoadingMessages(false); }
    };
    run();
    return () => { cancelled = true; };
  }, [activeUserId]);

  /* AUTO SCROLL */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    requestAnimationFrame(() => { el.scrollTop = el.scrollHeight; });
  }, [messages, otherTyping, activeUserId]);

  /* REALTIME */
  useEffect(() => {
    if (!activeUserId || !currentUserId) return;

    const roomId = [currentUserId, activeUserId].sort().join("__");
    const channel = supabase.channel(`chat:${roomId}`, { config: { broadcast: { self: false } } });

    channel.on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
      const m = payload.new as any;
      const involvesActive = (m.sender_id === activeUserId && m.receiver_id === currentUserId) || (m.sender_id === currentUserId && m.receiver_id === activeUserId);
      if (!involvesActive) return;

      setMessages((prev) => {
        if (prev.some((x) => x.id === m.id)) return prev;
        return [...prev, { id: m.id, senderId: m.sender_id, receiverId: m.receiver_id, content: m.content, readAt: m.read_at, createdAt: m.created_at, event: m.event ?? null, payload: m.payload ?? null }];
      });

      if (m.sender_id === activeUserId) {
        markMessagesAsRead(activeUserId).catch(() => {});
        setOtherTyping(false);
        if (otherTypingTimeoutRef.current) clearTimeout(otherTypingTimeoutRef.current);
      }
    });

    channel.on("broadcast", { event: "typing" }, (payload) => {
      if (payload.payload?.from !== activeUserId) return;
      setOtherTyping(true);
      if (otherTypingTimeoutRef.current) clearTimeout(otherTypingTimeoutRef.current);
      otherTypingTimeoutRef.current = setTimeout(() => setOtherTyping(false), 3000);
    });

    channel.on("broadcast", { event: "stop_typing" }, (payload) => {
      if (payload.payload?.from !== activeUserId) return;
      setOtherTyping(false);
      if (otherTypingTimeoutRef.current) clearTimeout(otherTypingTimeoutRef.current);
    });

    channel.subscribe();
    channelRef.current = channel;

    return () => {
      setOtherTyping(false);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (otherTypingTimeoutRef.current) clearTimeout(otherTypingTimeoutRef.current);
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [activeUserId, currentUserId, supabase]);

  /* LOAD NOTES UNTUK SHARE */
  useEffect(() => {
    if (!shareOpen) return;
    setNotesLoading(true);
    getNotes(null).then((data) => setNotes(data || [])).catch(console.error).finally(() => setNotesLoading(false));
    try {
      const custom = JSON.parse(localStorage.getItem("notebook_custom_folders") || "[]");
      const subs = JSON.parse(localStorage.getItem("notebook_subfolders") || "[]");
      setFolders([...(Array.isArray(custom) ? custom : []), ...(Array.isArray(subs) ? subs : [])]);
    } catch { setFolders([]); }
  }, [shareOpen]);

  const broadcastTyping = useCallback(() => {
    const ch = channelRef.current;
    if (!ch || !currentUserId) return;
    const now = Date.now();
    if (now - lastTypingSentRef.current < 1500) return;
    lastTypingSentRef.current = now;
    ch.send({ type: "broadcast", event: "typing", payload: { from: currentUserId } });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => { ch.send({ type: "broadcast", event: "stop_typing", payload: { from: currentUserId } }); }, 2000);
  }, [currentUserId]);

  const handleSend = useCallback(async () => {
    const text = draft.trim();
    if (!text || !activeUserId) return;

    setSending(true);
    const tempId = `temp-${Date.now()}`;
    setMessages((prev) => [...prev, { id: tempId, senderId: currentUserId || "", receiverId: activeUserId, content: text, readAt: null, createdAt: new Date().toISOString(), event: null, payload: null }]);
    setDraft("");

    channelRef.current?.send({ type: "broadcast", event: "stop_typing", payload: { from: currentUserId } });

    try {
      await sendMessage(activeUserId, text);
      const msgs = await getMessages(activeUserId);
      setMessages(msgs);
    } catch (err: any) {
      alert("Gagal kirim: " + err.message);
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
    } finally { setSending(false); }
  }, [draft, activeUserId, currentUserId]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleShareNote = async (note: Note) => {
    if (!activeUserId) return;
    try { await ensureConnection(activeUserId); } catch (err: any) { alert(`Gagal: ${err?.message}`); return; }
    try { await addNoteCollaborator(note.id, activeUserId); } catch (err: any) {}
    try { await sendNoteShare(activeUserId, note.id, note.title); const msgs = await getMessages(activeUserId); setMessages(msgs); } catch (err: any) {}
  };

  const handleShareFolder = async (folderName: string, noteIds: string[]) => {
    if (!activeUserId) return;
    try { await ensureConnection(activeUserId); } catch (err: any) { alert(`Gagal: ${err?.message}`); return; }
    for (const id of noteIds) { try { await addNoteCollaborator(id, activeUserId); } catch (err: any) {} }
    try { await sendFolderShare(activeUserId, folderName, noteIds, noteIds.length); const msgs = await getMessages(activeUserId); setMessages(msgs); } catch (err: any) {}
  };

  const activeUser = connections.find((c) => c.userId === activeUserId);

  /* ============================================================
     RENDER
     ============================================================ */
  return (
    <>
      {/* Overlay Mobile */}
      {isOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm md:hidden" onClick={onClose} />
      )}

      {/* 
        PERUBAHAN DESAIN PANEL:
        1. bg-black/40 backdrop-blur-md (transparan seperti graph).
        2. rounded-3xl (sudut melengkung).
        3. border border-white/20 (bingkai tipis seperti graph).
        4. Di mobile, margin ditambahkan agar tidak menempel tembok.
      */}
      <aside
        className={`flex flex-col shadow-2xl transition-transform duration-300 
          
          /* Gaya Kaca (Glassmorphism) */
          rounded-3xl border border-white/20 bg-[#1C1F26]/60 backdrop-blur-xl

          /* Mobile setup (melayang dengan margin) */
          fixed right-3 top-16 bottom-3 z-50 w-[calc(100vw-24px)] max-w-sm
          ${isOpen ? "translate-x-0" : "pointer-events-none translate-x-[120%]"}
          
          /* Desktop setup (Mengisi penuh tinggi wrapper yang sudah diberi padding) */
          md:static md:inset-auto md:z-auto md:h-full md:w-full md:max-w-none md:translate-x-0 md:pointer-events-auto
        `}
      >
        {/* ==================== HEADER ==================== */}
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-4">
          {activeUser ? (
            <>
              <button type="button" onClick={() => setActiveUserId(null)} className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 hover:bg-white/10 hover:text-white">
                <ArrowLeft size={18} />
              </button>
              <Avatar name={activeUser.name} initials={activeUser.initials} avatarUrl={activeUser.avatarUrl} size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-white">{activeUser.name}</p>
                <p className="truncate text-[10px] text-gray-400">
                  {otherTyping ? <span className="text-emerald-400">sedang mengetik...</span> : <>@{activeUser.username}</>}
                </p>
              </div>
              <button type="button" onClick={() => setCallOpen(true)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-black hover:bg-gray-200">
                <Video size={16} />
              </button>
            </>
          ) : (
            <>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/20">
                <MessageCircle size={18} />
              </div>
              <div className="flex-1">
                <p className="text-[15px] font-bold text-white tracking-tight">Koneksi & Chat</p>
                <p className="text-[10px] text-gray-400">{connections.length} koneksi</p>
              </div>
            </>
          )}
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 hover:bg-white/10 hover:text-white">
            <X size={18} />
          </button>
        </div>

        {/* ==================== BODY ==================== */}
        {!activeUser ? (
          <div className="flex-1 overflow-y-auto p-2 [scrollbar-width:thin]">
            {loadingList ? (
              <div className="flex h-full items-center justify-center"><Loader2 size={24} className="animate-spin text-gray-400" /></div>
            ) : connections.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-8 text-center">
                <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-white/10 bg-white/5 shadow-xl backdrop-blur-md">
                  <MessageCircle size={36} className="text-gray-400" strokeWidth={1.5} />
                </div>
                <h3 className="text-sm font-bold text-white">Belum ada koneksi</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-gray-400 max-w-[200px]">
                  Terima request atau kirim koneksi baru dari peta untuk mulai berdiskusi.
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {connections.map((c) => (
                  <button key={c.connectionId} type="button" onClick={() => setActiveUserId(c.userId)} className="flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-3 text-left transition-all hover:border-white/10 hover:bg-white/5">
                    <Avatar name={c.name} initials={c.initials} avatarUrl={c.avatarUrl} size={44} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-gray-100">{c.name}</p>
                        {c.lastMessageAt && <span className="shrink-0 text-[9px] text-gray-500">{formatTime(c.lastMessageAt)}</span>}
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="truncate text-[11px] text-gray-400">{c.lastMessage || "Mulai percakapan..."}</p>
                        {c.unreadCount > 0 && <span className="flex h-4 min-w-[16px] shrink-0 items-center justify-center rounded-full bg-white px-1.5 text-[9px] font-bold text-black">{c.unreadCount}</span>}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* CHAT ROOM */
          <>
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 [scrollbar-width:thin]" style={{ backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.03) 1px, transparent 1px)", backgroundSize: "20px 20px" }}>
              {loadingMessages ? (
                <div className="flex h-full items-center justify-center"><Loader2 size={24} className="animate-spin text-gray-400" /></div>
              ) : messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <p className="text-xs text-gray-400">Belum ada pesan. Sapa dia!</p>
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const isMine = msg.senderId === currentUserId;
                  const prev = messages[idx - 1];
                  const showDate = !prev || new Date(prev.createdAt).toDateString() !== new Date(msg.createdAt).toDateString();
                  const isSameSenderAsPrev = prev && prev.senderId === msg.senderId && !showDate;
                  const msgType = msg.event || "text";
                  const metadata = msg.payload || {};
                  const isTemp = msg.id.startsWith("temp-");

                  return (
                    <div key={msg.id}>
                      {showDate && (
                        <div className="my-4 flex justify-center">
                          <span className="rounded-full border border-white/10 bg-black/40 px-3 py-1 text-[9px] font-medium text-gray-300 shadow-sm backdrop-blur-md">{formatDate(msg.createdAt)}</span>
                        </div>
                      )}

                      <div className={`mb-1.5 flex items-end gap-2 ${isMine ? "justify-end" : "justify-start"}`}>
                        {!isMine && (
                          <div className="w-7 shrink-0">
                            {!isSameSenderAsPrev && <Avatar name={activeUser.name} initials={activeUser.initials} avatarUrl={activeUser.avatarUrl} size={28} />}
                          </div>
                        )}

                        <div className={`relative max-w-[80%] overflow-hidden rounded-2xl text-[13px] leading-relaxed shadow-lg backdrop-blur-md ${
                          isMine ? "rounded-br-sm bg-white text-black" : "rounded-bl-sm border border-white/10 bg-white/10 text-white"
                        } ${isSameSenderAsPrev && !isMine ? "rounded-tl-md" : ""} ${isTemp ? "opacity-60" : ""}`}>
                          
                          {msgType === "note_share" && metadata.noteId ? (
                            <button type="button" onClick={() => {
                              const isCode = isSharedCodeNote(metadata.noteTitle);
                              if (isCode) window.dispatchEvent(new CustomEvent(OPEN_CODE_PANEL_EVENT, { detail: { noteId: metadata.noteId, filename: metadata.noteTitle } }));
                              else { onClose(); router.push(`/notebook/detail/${metadata.noteId}`); }
                            }} className="flex w-full items-center gap-2.5 p-3 text-left hover:opacity-80">
                              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${isMine ? "bg-black/10" : "bg-white/10"}`}>
                                {isSharedCodeNote(metadata.noteTitle) ? <Code size={15} /> : isSharedPptNote(metadata.noteTitle) ? <Presentation size={15} /> : <FileText size={15} />}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className={`text-[9px] font-medium uppercase tracking-wider ${isMine ? "text-black/50" : "text-gray-400"}`}>Catatan dibagikan</p>
                                <p className={`truncate text-xs font-semibold ${isMine ? "text-black" : "text-white"}`}>{metadata.noteTitle}</p>
                              </div>
                            </button>
                          ) : msgType === "folder_share" && metadata.folderName ? (
                            <button type="button" onClick={() => { onClose(); router.push("/notebook"); }} className="flex w-full items-center gap-2.5 p-3 text-left hover:opacity-80">
                              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${isMine ? "bg-black/10" : "bg-white/10"}`}>
                                <FolderIcon size={15} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className={`text-[9px] font-medium uppercase tracking-wider ${isMine ? "text-black/50" : "text-gray-400"}`}>Folder dibagikan</p>
                                <p className={`truncate text-xs font-semibold ${isMine ? "text-black" : "text-white"}`}>{metadata.folderName}</p>
                              </div>
                            </button>
                          ) : (
                            <div className="px-3.5 py-2.5"><p className="whitespace-pre-wrap break-words">{msg.content}</p></div>
                          )}

                          <div className={`px-3.5 pb-2 text-right text-[9px] ${isMine ? "text-black/40" : "text-gray-400"}`}>
                            {formatTime(msg.createdAt)} {isMine && !isTemp && <span className="ml-1">{msg.readAt ? "✓✓" : "✓"}</span>}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {otherTyping && activeUser && (
                <div className="mb-1.5 flex items-end gap-2 justify-start">
                  <div className="w-7 shrink-0">
                    <Avatar name={activeUser.name} initials={activeUser.initials} avatarUrl={activeUser.avatarUrl} size={28} />
                  </div>
                  <div className="rounded-2xl rounded-bl-sm border border-white/10 bg-white/10 px-3 py-2.5 shadow-md backdrop-blur-md">
                    <div className="flex items-center gap-1">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-300" style={{ animationDelay: "0ms" }} />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-300" style={{ animationDelay: "150ms" }} />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-300" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* INPUT CHAT */}
            <div className="shrink-0 p-4">
              <div className="flex items-end gap-2 rounded-3xl border border-white/20 bg-black/40 px-2 py-2 shadow-xl backdrop-blur-xl focus-within:border-white/40 focus-within:bg-black/60 transition-all">
                <button type="button" onClick={() => setShareOpen(true)} className="mb-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-400 hover:bg-white/10 hover:text-white transition-colors">
                  <Paperclip size={18} />
                </button>
                
                <textarea
                  value={draft}
                  onChange={(e) => { setDraft(e.target.value); broadcastTyping(); }}
                  onKeyDown={handleKeyDown}
                  placeholder="Tulis pesan..."
                  rows={1}
                  className="max-h-24 flex-1 resize-none bg-transparent py-2 text-[13px] text-white placeholder-gray-400 focus:outline-none"
                />
                
                <button type="button" onClick={handleSend} disabled={!draft.trim() || sending} className="mb-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-black transition-all hover:bg-gray-200 active:scale-90 disabled:opacity-40">
                  {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} strokeWidth={2.5} />}
                </button>
              </div>
            </div>
          </>
        )}
      </aside>
    </>
  );
}