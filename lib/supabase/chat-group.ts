import { createClient } from "@/lib/supabase/client";

export type GroupMessage = {
  id: string;
  roomId: string;
  senderId: string;
  content: string;
  createdAt: string;
  event?: string | null;
  payload?: Record<string, any> | null;
};

const ROOM_DEFAULT = "ruang-riset-tim";

export async function getGroupMessages(
  roomId = ROOM_DEFAULT
): Promise<GroupMessage[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("group_messages")
    .select("*")
    .eq("room_id", roomId)
    .order("created_at", { ascending: true })
    .limit(200);
  if (error) throw error;
  return (data ?? []).map((m: any) => ({
    id: m.id,
    roomId: m.room_id,
    senderId: m.sender_id,
    content: m.content,
    createdAt: m.created_at,
    event: m.event ?? null,
    payload: m.payload ?? null,
  }));
}

export async function sendGroupMessage(
  content: string,
  roomId = ROOM_DEFAULT
) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Belum login");

  const trimmed = content.trim();
  if (!trimmed) return;

  const { error } = await supabase.from("group_messages").insert({
    room_id: roomId,
    sender_id: user.id,
    content: trimmed,
  });
  if (error) throw error;
}

/** Kirim system message — dipakai saat ada join/leave */
export async function sendSystemMessage(
  content: string,
  event: "join" | "leave" | "info" = "info",
  payload: Record<string, any> = {},
  roomId = ROOM_DEFAULT
) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Belum login");

  const { error } = await supabase.from("group_messages").insert({
    room_id: roomId,
    sender_id: user.id,        // sistem pakai sender = user yang trigger
    content,
    event,
    payload,
  });
  if (error) throw error;
}

/** Subscribe pesan grup (INSERT) */
export function subscribeGroupMessages(
  roomId: string,
  onNew: (msg: GroupMessage) => void
) {
  const supabase = createClient();
  const channelName = `group-${roomId}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;

  const channel = supabase
    .channel(channelName)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "group_messages",
        filter: `room_id=eq.${roomId}`,
      },
      (payload) => {
        const m: any = payload.new;
        onNew({
          id: m.id,
          roomId: m.room_id,
          senderId: m.sender_id,
          content: m.content,
          createdAt: m.created_at,
          event: m.event ?? null,
          payload: m.payload ?? null,
        });
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

/** Subscribe perubahan koneksi (DELETE/INSERT) → untuk update member list */
export function subscribeConnections(
  onChange: (payload: { eventType: string; row: any }) => void
) {
  const supabase = createClient();
  const channelName = `connections-${Math.random().toString(36).slice(2, 10)}`;

  const channel = supabase
    .channel(channelName)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "connections" },
      (payload) => {
        onChange({ eventType: payload.eventType, row: payload.new ?? payload.old });
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}