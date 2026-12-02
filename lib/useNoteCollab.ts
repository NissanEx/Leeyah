"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Editor } from "@tiptap/react";

export type RemoteUser = {
  userId: string;
  name: string;
  initials: string;
  avatarUrl?: string | null;
  color: string;
  from: number;
  to: number;
  lastActive: number;
};

const COLORS = [
  "#ef4444", "#f59e0b", "#10b981", "#3b82f6",
  "#8b5cf6", "#ec4899", "#06b6d4", "#f97316",
];

function pickColor(userId: string) {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = (hash << 5) - hash + userId.charCodeAt(i);
  }
  return COLORS[Math.abs(hash) % COLORS.length];
}

export function useNoteCollab({
  noteId,
  editor,
  currentUser,
}: {
  noteId?: string;
  editor: Editor | null;
  currentUser: {
    id: string;
    name: string;
    initials: string;
    avatarUrl?: string | null;
  } | null;
}) {
  const [remoteUsers, setRemoteUsers] = useState<RemoteUser[]>([]);
  const channelRef = useRef<any>(null);
  const lastBroadcastRef = useRef<number>(0);
  const applyingRemoteRef = useRef(false);
  const supabase = createClient();

  /* Join channel per note */
  useEffect(() => {
    if (!noteId || !currentUser || !editor) return;

    const channel = supabase.channel(`note:${noteId}`, {
      config: {
        broadcast: { self: false },
        presence: { key: currentUser.id },
      },
    });

    channel
      /* Cursor dari user lain */
      .on("broadcast", { event: "cursor" }, (payload: any) => {
        const data = payload.payload;
        if (data.userId === currentUser.id) return;
        setRemoteUsers((prev) => {
          const existing = prev.find((u) => u.userId === data.userId);
          const updated: RemoteUser = {
            userId: data.userId,
            name: data.name,
            initials: data.initials,
            avatarUrl: data.avatarUrl,
            color: pickColor(data.userId),
            from: data.from,
            to: data.to,
            lastActive: Date.now(),
          };
          if (existing) {
            return prev.map((u) => (u.userId === data.userId ? updated : u));
          }
          return [...prev, updated];
        });
      })
      /* Konten sync live */
      .on("broadcast", { event: "content" }, (payload: any) => {
        const data = payload.payload;
        if (data.userId === currentUser.id) return;
        if (!editor) return;

        applyingRemoteRef.current = true;
        const { from, to } = editor.state.selection;
        editor.commands.setContent(data.html, { emitUpdate: false });
        try {
          editor.commands.setTextSelection({
            from: Math.min(from, editor.state.doc.content.size),
            to: Math.min(to, editor.state.doc.content.size),
          });
        } catch {}
        applyingRemoteRef.current = false;
      })
      .on("presence", { event: "leave" }, ({ key }: any) => {
        setRemoteUsers((prev) => prev.filter((u) => u.userId !== key));
      })
      .subscribe(async (status: string) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            userId: currentUser.id,
            name: currentUser.name,
            joinedAt: Date.now(),
          });
        }
      });

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
      setRemoteUsers([]);
    };
  }, [noteId, currentUser?.id, editor, supabase]);

  /* Broadcast posisi cursor setiap kali selection berubah */
  useEffect(() => {
    if (!editor || !currentUser || !noteId) return;

    const handleSelection = () => {
      const ch = channelRef.current;
      if (!ch) return;

      const now = Date.now();
      if (now - lastBroadcastRef.current < 80) return;
      lastBroadcastRef.current = now;

      const { from, to } = editor.state.selection;
      ch.send({
        type: "broadcast",
        event: "cursor",
        payload: {
          userId: currentUser.id,
          name: currentUser.name,
          initials: currentUser.initials,
          avatarUrl: currentUser.avatarUrl,
          from,
          to,
        },
      });
    };

    editor.on("selectionUpdate", handleSelection);
    return () => {
      editor.off("selectionUpdate", handleSelection);
    };
  }, [editor, currentUser, noteId]);

  /* Broadcast konten setiap kali user ngetik (debounce 300ms) */
  useEffect(() => {
    if (!editor || !currentUser || !noteId) return;

    let timeout: NodeJS.Timeout;
    const handleUpdate = () => {
      if (applyingRemoteRef.current) return;
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        const ch = channelRef.current;
        if (!ch) return;
        ch.send({
          type: "broadcast",
          event: "content",
          payload: {
            userId: currentUser.id,
            html: editor.getHTML(),
          },
        });
      }, 300);
    };

    editor.on("update", handleUpdate);
    return () => {
      clearTimeout(timeout);
      editor.off("update", handleUpdate);
    };
  }, [editor, currentUser, noteId]);

  /* Cleanup cursor yang stale (> 5s gak update) */
  useEffect(() => {
    const interval = setInterval(() => {
      setRemoteUsers((prev) =>
        prev.filter((u) => Date.now() - u.lastActive < 5000)
      );
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return { remoteUsers };
}