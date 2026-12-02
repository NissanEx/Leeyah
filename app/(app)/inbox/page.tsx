"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { LetterList, LetterView, ComposeModal } from "./_components";
import {
  type Letter,
  type Attachment,
  type UserOption,
  type NoteOption,
  type Tab,
  toInitials,
  MAX_FILE_SIZE,
  detectNoteType,
} from "./_types";
import {
  getLetters,
  sendLetter,
  markLettersAsRead,
  ensureConnection,
} from "@/lib/connectivity";
import { getNotes } from "@/lib/notebook";
import { useUser } from "@/lib/hooks/useUser";
import { createClient } from "@/lib/supabase/client";

export default function InboxPage() {
  const { user: me } = useUser();
  const supabase = createClient();

  /* ===== STATE ===== */
  const [letters, setLetters] = useState<Letter[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("masuk");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [mobileView, setMobileView] = useState<"list" | "detail">("list");

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const [showCompose, setShowCompose] = useState(false);
  const [composeTo, setComposeTo] = useState<string | null>(null);
  const [composeSubject, setComposeSubject] = useState("");
  const [composeBody, setComposeBody] = useState("");
  const [composeSearch, setComposeSearch] = useState("");
  const [composeAttachments, setComposeAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);

  const [allUsers, setAllUsers] = useState<UserOption[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const [userNotes, setUserNotes] = useState<NoteOption[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(false);

  const [starredIds, setStarredIds] = useState<Set<string>>(new Set());

  const fileInputRef = useRef<HTMLInputElement>(null);

  const myName =
    me?.user_metadata?.full_name ||
    me?.user_metadata?.name ||
    me?.email?.split("@")[0] ||
    "Kamu";

  /* ===== LOAD STARRED dari localStorage ===== */
  useEffect(() => {
    if (!me?.id) return;
    try {
      const raw = localStorage.getItem(`starred-letters-${me.id}`);
      if (raw) setStarredIds(new Set(JSON.parse(raw)));
    } catch {}
  }, [me?.id]);

  const persistStarred = (set: Set<string>) => {
    if (!me?.id) return;
    try {
      localStorage.setItem(
        `starred-letters-${me.id}`,
        JSON.stringify(Array.from(set))
      );
    } catch {}
  };

  const handleToggleStar = (id: string) => {
    setStarredIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      persistStarred(next);
      return next;
    });
  };

  /* ===== LOAD LETTERS ===== */
  const loadLetters = useCallback(async () => {
    if (!me?.id) return;
    setLoading(true);
    try {
      const msgs = await getLetters();

      if (!msgs || msgs.length === 0) {
        setLetters([]);
        return;
      }

      const ids = new Set<string>();
      msgs.forEach((m) => {
        ids.add(m.senderId);
        ids.add(m.receiverId);
      });

      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url, institution")
        .in("id", Array.from(ids));

      const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

      const built: Letter[] = msgs.map((m) => {
        const isMine = m.senderId === me.id;
        const sender = profileMap.get(m.senderId);
        const receiver = profileMap.get(m.receiverId);

        const sName = sender?.full_name ?? (isMine ? myName : "Anonim");
        const rName = receiver?.full_name ?? (isMine ? "Anonim" : myName);

        /* Parse "SUBJECT\n\nBODY" */
        const raw = m.content || "";
        const sepIdx = raw.indexOf("\n\n");
        const subject =
          sepIdx > -1 ? raw.slice(0, sepIdx).trim() : raw.slice(0, 80);
        const body = sepIdx > -1 ? raw.slice(sepIdx + 2) : "";

        return {
          id: m.id,
          senderId: m.senderId,
          senderName: sName,
          senderInitials: toInitials(sName),
          senderAvatar: sender?.avatar_url ?? null,
          senderEmail: m.senderId.slice(0, 8) + "@leeyah.app",
          receiverId: m.receiverId,
          receiverName: rName,
          receiverInitials: toInitials(rName),
          receiverAvatar: receiver?.avatar_url ?? null,
          receiverEmail: m.receiverId.slice(0, 8) + "@leeyah.app",
          content: body || raw,
          subject: subject || "(tanpa subjek)",
          createdAt: m.createdAt,
          readAt: m.readAt,
          event: m.event ?? null,
          payload: m.payload ?? null,
          isMine,
          starred: false,
        };
      });

      /* Apply starred */
      const withStarred = built.map((l) => ({
        ...l,
        starred: starredIds.has(l.id),
      }));

      setLetters(withStarred);
    } catch (err) {
      console.error("[Inbox] load error:", err);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.id, myName, supabase]);

  useEffect(() => {
    loadLetters();
  }, [loadLetters]);

  /* Sync starred ke letters ketika set berubah */
  useEffect(() => {
    setLetters((prev) =>
      prev.map((l) => ({ ...l, starred: starredIds.has(l.id) }))
    );
  }, [starredIds]);

  /* ===== FILTER ===== */
  const filteredLetters = letters.filter((l) => {
    if (tab === "masuk" && l.isMine) return false;
    if (tab === "terkirim" && !l.isMine) return false;
    if (search) {
      const q = search.toLowerCase();
      const other = l.isMine ? l.receiverName : l.senderName;
      return (
        other.toLowerCase().includes(q) ||
        l.subject.toLowerCase().includes(q) ||
        l.content.toLowerCase().includes(q)
      );
    }
    return true;
  });

  useEffect(() => {
    if (filteredLetters.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !filteredLetters.some((l) => l.id === selectedId)) {
      setSelectedId(filteredLetters[0].id);
    }
  }, [filteredLetters, selectedId]);

  /* Reset mobile view ke "list" saat ganti tab */
  useEffect(() => {
    setMobileView("list");
  }, [tab]);

  /* ===== MARK AS READ ===== */
  useEffect(() => {
    if (!selectedId) return;
    const letter = letters.find((l) => l.id === selectedId);
    if (!letter || letter.isMine || letter.readAt) return;

    (async () => {
      try {
        await markLettersAsRead(letter.senderId);
        setLetters((prev) =>
          prev.map((l) =>
            l.id === selectedId
              ? { ...l, readAt: new Date().toISOString() }
              : l
          )
        );
      } catch (err) {
        console.warn("[Inbox] mark read error:", err);
      }
    })();
  }, [selectedId, letters]);

  /* ===== LOAD USERS ===== */
  const loadUsers = useCallback(async () => {
    if (!me?.id) return;
    setLoadingUsers(true);
    try {
      const { data } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url")
        .neq("id", me.id)
        .order("full_name", { ascending: true })
        .limit(100);

      setAllUsers(
        (data ?? []).map((p) => ({
          id: p.id,
          name: p.full_name ?? "Anonim",
          email: p.id.slice(0, 8) + "@leeyah.app",
          initials: toInitials(p.full_name ?? "Anonim"),
          avatar: p.avatar_url ?? null,
        }))
      );
    } finally {
      setLoadingUsers(false);
    }
  }, [me?.id, supabase]);

  /* ===== LOAD NOTES ===== */
  const loadNotes = useCallback(async () => {
    if (!me?.id) return;
    setLoadingNotes(true);
    try {
      const data = await getNotes(null);
      setUserNotes(
        (data ?? []).map((n: any) => {
          const title = n.title || "Tanpa judul";
          return {
            id: n.id,
            title,
            type: detectNoteType(title, n.type),
            preview: n.content_preview,
            updatedAt: n.updated_at,
          };
        })
      );
    } catch (err) {
      console.error("[Inbox] load notes error:", err);
    } finally {
      setLoadingNotes(false);
    }
  }, [me?.id]);

  useEffect(() => {
    if (showCompose) {
      loadUsers();
      loadNotes();
    }
  }, [showCompose, loadUsers, loadNotes]);

  /* ===== UPLOAD FILE ===== */
  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || !me?.id) return;
    setUploading(true);
    try {
      const newAttachments: Attachment[] = [];
      for (const file of Array.from(files)) {
        if (file.size > MAX_FILE_SIZE) {
          alert(`File "${file.name}" terlalu besar (max 10MB)`);
          continue;
        }
        const fileId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
        const path = `${me.id}/${fileId}-${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from("attachments")
          .upload(path, file, { cacheControl: "3600", upsert: false });

        if (uploadError) {
          console.error("[Upload] error:", uploadError);
          alert(`Gagal upload "${file.name}"`);
          continue;
        }

        const { data: urlData } = supabase.storage
          .from("attachments")
          .getPublicUrl(path);

        newAttachments.push({
          kind: "file",
          id: fileId,
          name: file.name,
          size: file.size,
          type: file.type,
          url: urlData.publicUrl,
          path,
        });
      }
      setComposeAttachments((prev) => [...prev, ...newAttachments]);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemoveAttachment = async (att: Attachment) => {
    setComposeAttachments((prev) => prev.filter((a) => a.id !== att.id));
    if (att.kind === "file") {
      try {
        await supabase.storage.from("attachments").remove([att.path]);
      } catch (err) {
        console.warn("[Remove] cleanup error:", err);
      }
    }
  };

  const handleAddNoteAttachment = (note: NoteOption) => {
    if (
      composeAttachments.some((a) => a.kind === "note" && a.noteId === note.id)
    )
      return;
    setComposeAttachments((prev) => [
      ...prev,
      {
        kind: "note",
        id: `note-${note.id}`,
        name: note.title,
        noteId: note.id,
        noteType: note.type,
        preview: note.preview,
      },
    ]);
  };

  /* ===== SEND COMPOSE ===== */
  const handleSendCompose = async () => {
    if (
      !composeTo ||
      (composeBody.trim().length === 0 && composeAttachments.length === 0) ||
      sending
    )
      return;

    setSending(true);
    try {
      await ensureConnection(composeTo);

      const subjectText = composeSubject.trim() || "(tanpa subjek)";
      const fullContent = composeBody.trim()
        ? `${subjectText}\n\n${composeBody.trim()}`
        : subjectText;

      if (composeAttachments.length === 0) {
        await sendLetter(composeTo, fullContent);
      } else {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) throw new Error("Belum login");

        const payloadAttachments = composeAttachments.map((a) =>
          a.kind === "file"
            ? {
                kind: "file",
                name: a.name,
                size: a.size,
                type: a.type,
                url: a.url,
                path: a.path,
              }
            : {
                kind: "note",
                name: a.name,
                noteId: a.noteId,
                noteType: a.noteType,
                preview: a.preview,
              }
        );

        const { error } = await supabase.from("messages").insert({
          sender_id: user.id,
          receiver_id: composeTo,
          content: fullContent,
          type: "letter",
          event: "attachment",
          payload: { attachments: payloadAttachments },
        });

        if (error) throw error;
      }

      setShowCompose(false);
      setComposeTo(null);
      setComposeSubject("");
      setComposeBody("");
      setComposeSearch("");
      setComposeAttachments([]);

      await loadLetters();
      setTab("terkirim");
    } catch (err) {
      console.error("[Inbox] send error:", err);
      alert("Gagal mengirim surat");
    } finally {
      setSending(false);
    }
  };

  /* ===== QUICK REPLY ===== */
  const handleQuickReply = async () => {
    const selected = letters.find((l) => l.id === selectedId);
    if (!draft.trim() || sending || !selected) return;

    const targetId = selected.isMine
      ? selected.receiverId
      : selected.senderId;

    setSending(true);
    try {
      await ensureConnection(targetId);
      await sendLetter(targetId, draft.trim());
      setDraft("");
      await loadLetters();
    } catch (err) {
      console.error("[Inbox] reply error:", err);
      alert("Gagal mengirim balasan");
    } finally {
      setSending(false);
    }
  };

  const handleOpenCompose = () => {
    setShowCompose(true);
    setComposeTo(null);
    setComposeSearch("");
    setComposeSubject("");
    setComposeBody("");
    setComposeAttachments([]);
  };

  /* ===== DERIVED ===== */
  const selected = letters.find((l) => l.id === selectedId);
  const unreadCount = letters.filter((l) => !l.isMine && !l.readAt).length;
  const selectedIndex = filteredLetters.findIndex((l) => l.id === selectedId);

  /* ===== RENDER ===== */
  return (
     <div className="flex h-full w-full overflow-hidden bg-white text-gray-900">
      <LetterList
        letters={letters}
        loading={loading}
        tab={tab}
        onTabChange={setTab}
        search={search}
        onSearchChange={setSearch}
        selectedId={selectedId}
        onSelect={(id) => {
          setSelectedId(id);
          setMobileView("detail");
        }}
        onCompose={handleOpenCompose}
        onToggleStar={handleToggleStar}
        unreadCount={unreadCount}
        filteredLetters={filteredLetters}
        mobileView={mobileView}
      />

      <LetterView
        selected={selected ?? null}
        draft={draft}
        onDraftChange={setDraft}
        onQuickReply={handleQuickReply}
        onToggleStar={handleToggleStar}
        sending={sending}
        myName={myName}
        onBack={() => setMobileView("list")}
        currentIndex={selectedIndex >= 0 ? selectedIndex : 0}
        totalCount={filteredLetters.length}
        mobileView={mobileView}
      />

      <ComposeModal
        open={showCompose}
        onClose={() => setShowCompose(false)}
        composeTo={composeTo}
        onComposeToChange={(id, name) => {
          setComposeTo(id);
          setComposeSearch(name ?? "");
        }}
        composeSearch={composeSearch}
        onComposeSearchChange={setComposeSearch}
        composeSubject={composeSubject}
        onComposeSubjectChange={setComposeSubject}
        composeBody={composeBody}
        onComposeBodyChange={setComposeBody}
        attachments={composeAttachments}
        onRemoveAttachment={handleRemoveAttachment}
        onUploadFiles={handleUploadFiles}
        onAddNoteAttachment={handleAddNoteAttachment}
        fileInputRef={fileInputRef}
        uploading={uploading}
        users={allUsers}
        loadingUsers={loadingUsers}
        notes={userNotes}
        loadingNotes={loadingNotes}
        sending={sending}
        onSend={handleSendCompose}
      />
    </div>
  );
}