"use client";

import { createClient } from "@/lib/supabase/client";

/* ============================================================
   CONFIG
   ============================================================ */
export const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

/* ============================================================
   ROOM ID — unik untuk 2 user
   ============================================================ */
export function makeRoomId(userA: string, userB: string): string {
  return [userA, userB].sort().join("__");
}

/* ============================================================
   SIGNAL SEND
   ============================================================ */
export async function sendSignal(
  roomId: string,
  senderId: string,
  type: "offer" | "answer" | "ice" | "join" | "leave" | "end",
  payload: any = null,
  receiverId: string | null = null
): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("call_signals").insert({
    room_id: roomId,
    sender_id: senderId,
    receiver_id: receiverId,
    type,
    payload,
  });
  if (error) console.error("[Signal] send error:", error);
}

/* ============================================================
   SUBSCRIBE — listen signals untuk room
   ============================================================ */
export function subscribeToRoom(
  roomId: string,
  onSignal: (signal: {
    id: string;
    type: string;
    sender_id: string;
    receiver_id: string | null;
    payload: any;
  }) => void
) {
  const supabase = createClient();

  const channel = supabase
    .channel(`call-${roomId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "call_signals",
        filter: `room_id=eq.${roomId}`,
      },
      (payload) => onSignal(payload.new as any)
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

/* ============================================================
   CLEANUP — hapus signal lama (> 1 menit)
   ============================================================ */
export async function cleanupRoom(roomId: string): Promise<void> {
  const supabase = createClient();
  const cutoff = new Date(Date.now() - 60_000).toISOString();
  await supabase
    .from("call_signals")
    .delete()
    .eq("room_id", roomId)
    .lt("created_at", cutoff);
}