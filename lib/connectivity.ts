import { createClient } from "@/lib/supabase/client";

/* ============================================================
   TYPES
   ============================================================ */
export type ConnectionStatus = "pending" | "accepted" | "rejected";

export type Connection = {
  id: string;
  name: string;
  username: string;
  initials: string;
  avatarUrl?: string | null;
  role?: string;
};

export type ConnectionEdge = {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: ConnectionStatus;
  createdAt: string;
};

export type ConnectionGraph = {
  nodes: Connection[];
  edges: ConnectionEdge[];
  currentUserId: string | null;
};

export type ConnectedUser = {
  connectionId: string;
  userId: string;
  name: string;
  username: string;
  initials: string;
  avatarUrl?: string | null;
  lastMessage?: string;
  lastMessageAt?: string;
  unreadCount: number;
};

export type Message = {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  readAt: string | null;
  createdAt: string;
  event?: string | null;
  payload?: Record<string, any> | null;
};

export type ConnectionRequestResult = {
  edgeId: string;
  status: "pending" | "accepted";
};

export type NodePositionMap = Record<string, { x: number; y: number }>;

/* ============================================================
   HELPERS
   ============================================================ */
function toNode(p: any, fallbackAvatar?: string | null): Connection {
  const fullName = p.full_name ?? "Anonim";
  const initials = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w: string) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return {
    id: p.id,
    name: fullName,
    username: p.id.slice(0, 8),
    initials: initials || "??",
    avatarUrl: p.avatar_url ?? fallbackAvatar ?? null,
    role: p.institution ?? undefined,
  };
}

function mapMessage(m: any): Message {
  return {
    id: m.id,
    senderId: m.sender_id,
    receiverId: m.receiver_id,
    content: m.content,
    readAt: m.read_at,
    createdAt: m.created_at,
    event: m.event ?? null,
    payload: m.payload ?? null,
  };
}

/* ============================================================
   MESSAGES — Khusus CHAT (untuk Connectivity panel)
   ============================================================ */
export async function getMessages(otherUserId: string): Promise<Message[]> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .eq("type", "chat")
    .or(
      `and(sender_id.eq.${user.id},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${user.id})`
    )
    .order("created_at", { ascending: true })
    .limit(200);

  if (error) throw error;
  return (data ?? []).map(mapMessage);
}

export async function sendMessage(
  receiverId: string,
  content: string
): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("User belum login");

  const trimmed = content.trim();
  if (!trimmed) return;

  const { error } = await supabase.from("messages").insert({
    sender_id: user.id,
    receiver_id: receiverId,
    content: trimmed,
    type: "chat",
  });

  if (error) throw error;
}

export async function markMessagesAsRead(senderId: string): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("type", "chat")
    .eq("sender_id", senderId)
    .eq("receiver_id", user.id)
    .is("read_at", null);
}

/* ============================================================
   LETTERS — Khusus SURAT (untuk Inbox)
   ============================================================ */
export async function getLetters(): Promise<Message[]> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .eq("type", "letter")
    .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) throw error;
  return (data ?? []).map(mapMessage);
}

export async function sendLetter(
  receiverId: string,
  content: string
): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Belum login");

  const trimmed = content.trim();
  if (!trimmed) return;

  const { error } = await supabase.from("messages").insert({
    sender_id: user.id,
    receiver_id: receiverId,
    content: trimmed,
    type: "letter",
  });

  if (error) throw error;
}

export async function markLettersAsRead(senderId: string): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("type", "letter")
    .eq("sender_id", senderId)
    .eq("receiver_id", user.id)
    .is("read_at", null);
}

/* ============================================================
   ATTACHMENT MESSAGES — Semua masuk sebagai CHAT
   ============================================================ */
export async function sendNoteShare(
  receiverId: string,
  noteId: string,
  noteTitle: string
): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { error } = await supabase.from("messages").insert({
    sender_id: user.id,
    receiver_id: receiverId,
    content: `📎 Membagikan catatan: ${noteTitle}`,
    type: "chat",
    event: "note_share",
    payload: { noteId, noteTitle },
  });

  if (error) throw error;
}

export async function sendImageMessage(
  receiverId: string,
  imageDataUrl: string
): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { error } = await supabase.from("messages").insert({
    sender_id: user.id,
    receiver_id: receiverId,
    content: "📷 Foto",
    type: "chat",
    event: "image",
    payload: { imageDataUrl },
  });
  if (error) throw error;
}

export async function sendFolderShare(
  receiverId: string,
  folderName: string,
  noteIds: string[],
  noteCount: number
): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { error } = await supabase.from("messages").insert({
    sender_id: user.id,
    receiver_id: receiverId,
    content: `Shared folder: ${folderName}`,
    type: "chat",
    event: "folder_share",
    payload: { folderName, noteIds, noteCount },
  });
  if (error) throw error;
}

/* ============================================================
   GET CONNECTION GRAPH
   ============================================================ */
export async function getConnectionGraph(): Promise<ConnectionGraph> {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { nodes: [], edges: [], currentUserId: null };
  }

  const oauthAvatar =
    user.user_metadata?.avatar_url ?? user.user_metadata?.picture ?? null;

  const oauthName =
    user.user_metadata?.full_name ??
    user.user_metadata?.name ??
    user.email ??
    "Anonim";

  /* 1. AUTO-ENSURE profile */
  const { data: myProfileCheck } = await supabase
    .from("profiles")
    .select("id, avatar_url, full_name")
    .eq("id", user.id)
    .maybeSingle();

  if (!myProfileCheck) {
    await supabase.from("profiles").insert({
      id: user.id,
      full_name: oauthName,
      avatar_url: oauthAvatar,
    });
  } else {
    const patch: Record<string, string> = {};
    if (!myProfileCheck.avatar_url && oauthAvatar) {
      patch.avatar_url = oauthAvatar;
    }
    if (!myProfileCheck.full_name && oauthName) {
      patch.full_name = oauthName;
    }
    if (Object.keys(patch).length > 0) {
      await supabase.from("profiles").update(patch).eq("id", user.id);
    }
  }

  /* 2. Ambil profil CURRENT USER */
  const { data: me, error: meError } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, institution")
    .eq("id", user.id)
    .maybeSingle();

  if (meError) console.error("getConnectionGraph me error:", meError);

  /* 3. Ambil edges — hanya status aktif */
  const { data: edges, error: edgesError } = await supabase
    .from("connections")
    .select("*")
    .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`)
    .in("status", ["pending", "accepted"]);

  if (edgesError) console.error("getConnectionGraph edges error:", edgesError);

  /* 4. Kumpulkan ID user yang terlibat */
  const relatedIds = new Set<string>();
  relatedIds.add(user.id);
  (edges ?? []).forEach((e) => {
    if (e.requester_id !== user.id) relatedIds.add(e.requester_id);
    if (e.addressee_id !== user.id) relatedIds.add(e.addressee_id);
  });

  /* 5. Ambil profil user lain */
  const otherIds = Array.from(relatedIds).filter((id) => id !== user.id);

  let profiles: any[] = [];
  if (otherIds.length > 0) {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, avatar_url, institution")
      .in("id", otherIds);

    if (error) console.error("getConnectionGraph profiles error:", error);
    profiles = data ?? [];
  }

  const nodes: Connection[] = [];

  if (me) {
    nodes.push(toNode(me, oauthAvatar));
  }

  const profileMap = new Map((profiles ?? []).map((p: any) => [p.id, p]));

  otherIds.forEach((id) => {
    if (nodes.find((n) => n.id === id)) return;

    const profile = profileMap.get(id);

    if (profile) {
      nodes.push(toNode(profile));
    } else {
      console.warn(
        `[getConnectionGraph] Profile tidak ditemukan untuk user: ${id}. Pakai fallback.`
      );
      nodes.push({
        id,
        name: "User Baru",
        username: id.slice(0, 8),
        initials: "??",
        avatarUrl: null,
      });
    }
  });

  /* 6. Map edges */
  const mapped: ConnectionEdge[] = (edges ?? []).map((e) => ({
    id: e.id,
    requesterId: e.requester_id,
    addresseeId: e.addressee_id,
    status: e.status as ConnectionStatus,
    createdAt: e.created_at,
  }));

  return { nodes, edges: mapped, currentUserId: user.id };
}

/* ============================================================
   GET ACCEPTED CONNECTIONS — untuk panel chat
   ✅ Filter type="chat" agar surat tidak tercampur
   ============================================================ */
export async function getAcceptedConnections(): Promise<ConnectedUser[]> {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: edges, error: edgesError } = await supabase
    .from("connections")
    .select("*")
    .eq("status", "accepted")
    .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);

  if (edgesError) throw edgesError;
  if (!edges || edges.length === 0) return [];

  const otherIds = edges.map((e) =>
    e.requester_id === user.id ? e.addressee_id : e.requester_id
  );

  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, institution")
    .in("id", otherIds);

  if (profilesError) throw profilesError;

  const results: ConnectedUser[] = [];

  for (const edge of edges) {
    const otherId =
      edge.requester_id === user.id ? edge.addressee_id : edge.requester_id;
    const profile = profiles?.find((p) => p.id === otherId);
    if (!profile) continue;

    /* Last message — KHUSUS CHAT */
    const { data: lastMsg } = await supabase
      .from("messages")
      .select("content, created_at")
      .eq("type", "chat")
      .or(
        `and(sender_id.eq.${user.id},receiver_id.eq.${otherId}),and(sender_id.eq.${otherId},receiver_id.eq.${user.id})`
      )
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    /* Unread count — KHUSUS CHAT */
    const { count } = await supabase
      .from("messages")
      .select("*", { count: "exact", head: true })
      .eq("type", "chat")
      .eq("sender_id", otherId)
      .eq("receiver_id", user.id)
      .is("read_at", null);

    const fullName = profile.full_name ?? "Anonim";
    const initials = fullName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w: string) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

    results.push({
      connectionId: edge.id,
      userId: otherId,
      name: fullName,
      username: otherId.slice(0, 8),
      initials: initials || "??",
      avatarUrl: profile.avatar_url,
      lastMessage: lastMsg?.content,
      lastMessageAt: lastMsg?.created_at,
      unreadCount: count ?? 0,
    });
  }

  results.sort((a, b) => {
    const ta = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
    const tb = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
    return tb - ta;
  });

  return results;
}

/* ============================================================
   CONNECTION REQUESTS
   ============================================================ */
export async function sendConnectionRequest(
  targetUserId: string
): Promise<ConnectionRequestResult> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Belum login");
  if (user.id === targetUserId)
    throw new Error("Tidak bisa menghubungkan diri sendiri");

  const { data: existing } = await supabase
    .from("connections")
    .select("id, status")
    .or(
      `and(requester_id.eq.${user.id},addressee_id.eq.${targetUserId}),` +
        `and(requester_id.eq.${targetUserId},addressee_id.eq.${user.id})`
    )
    .maybeSingle();

  if (existing) {
    return {
      edgeId: existing.id,
      status: existing.status as "pending" | "accepted",
    };
  }

  const { data, error } = await supabase
    .from("connections")
    .insert({
      requester_id: user.id,
      addressee_id: targetUserId,
      status: "pending",
    })
    .select("id, status")
    .single();

  if (error) throw error;
  return {
    edgeId: data.id,
    status: data.status as "pending" | "accepted",
  };
}

export async function requestConnection(
  addresseeId: string,
  message?: string
): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("User belum login");
  if (user.id === addresseeId)
    throw new Error("Tidak bisa konek ke diri sendiri");

  const { error } = await supabase.from("connections").insert({
    requester_id: user.id,
    addressee_id: addresseeId,
    status: "pending",
    message,
  });

  if (error) {
    if (error.code === "23505") {
      throw new Error("Request koneksi sudah pernah dikirim");
    }
    throw error;
  }
}

export async function respondConnection(
  connectionId: string,
  status: "accepted" | "rejected"
): Promise<void> {
  const supabase = createClient();

  const { error } = await supabase
    .from("connections")
    .update({
      status,
      responded_at: new Date().toISOString(),
    })
    .eq("id", connectionId);

  if (error) throw error;
}

export async function deleteConnection(connectionId: string): Promise<void> {
  const supabase = createClient();

  console.log("[deleteConnection] Mencoba hapus edge:", connectionId);

  const { data, error } = await supabase
    .from("connections")
    .delete()
    .eq("id", connectionId)
    .select();

  console.log("[deleteConnection] Hasil:", { data, error });

  if (error) throw error;

  if (!data || data.length === 0) {
    throw new Error(
      `Tidak ada row yang terhapus. ID: ${connectionId}. Cek RLS atau ID salah.`
    );
  }
}

export async function checkConnectionStatus(
  a: string,
  b: string
): Promise<"accepted" | "pending" | "none"> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("connections")
    .select("status")
    .or(
      `and(requester_id.eq.${a},addressee_id.eq.${b}),and(requester_id.eq.${b},addressee_id.eq.${a})`
    )
    .maybeSingle();

  if (error) throw error;
  if (!data) return "none";
  return data.status as "accepted" | "pending";
}

export async function ensureConnection(otherUserId: string): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || user.id === otherUserId) return;

  const { data: existing } = await supabase
    .from("connections")
    .select("id, status")
    .or(
      `and(requester_id.eq.${user.id},addressee_id.eq.${otherUserId}),and(requester_id.eq.${otherUserId},addressee_id.eq.${user.id})`
    )
    .maybeSingle();

  if (existing) return;

  const { error } = await supabase.from("connections").insert({
    requester_id: user.id,
    addressee_id: otherUserId,
    status: "accepted",
  });

  if (error) console.error("[ensureConnection]", error);
}

export async function cancelConnectionRequest(
  targetUserId: string
): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Belum login");

  const { error } = await supabase
    .from("connections")
    .delete()
    .eq("requester_id", user.id)
    .eq("addressee_id", targetUserId)
    .eq("status", "pending");

  if (error) throw error;
}

/* ============================================================
   NODE POSITIONS
   ============================================================ */
export async function getAllNodePositions(): Promise<NodePositionMap> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("user_node_positions")
    .select("user_id, x, y");

  if (error) {
    console.error("[Positions] load error:", error);
    return {};
  }

  const map: NodePositionMap = {};
  (data || []).forEach((row) => {
    map[row.user_id] = { x: Number(row.x), y: Number(row.y) };
  });
  return map;
}

export async function saveNodePosition(
  userId: string,
  x: number,
  y: number
): Promise<void> {
  const supabase = createClient();

  const { error } = await supabase.from("user_node_positions").upsert(
    {
      user_id: userId,
      x,
      y,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  if (error) {
    console.error("[Positions] save error:", error);
    throw error;
  }
}

/* ============================================================
   NOTE COLLABORATORS
   ============================================================ */
export async function addNoteCollaborator(
  noteId: string,
  collaboratorId: string
): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { error } = await supabase.from("note_collaborators").upsert(
    {
      note_id: noteId,
      owner_id: user.id,
      collaborator_id: collaboratorId,
    },
    { onConflict: "note_id,collaborator_id" }
  );
  if (error) throw error;
}

export async function getNoteCollaborators(
  noteId: string
): Promise<string[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("note_collaborators")
    .select("collaborator_id")
    .eq("note_id", noteId);
  if (error) throw error;
  return (data || []).map((r: any) => r.collaborator_id);
}

export async function removeNoteCollaborator(
  noteId: string,
  collaboratorId: string
): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("note_collaborators")
    .delete()
    .eq("note_id", noteId)
    .eq("collaborator_id", collaboratorId);
  if (error) throw error;
}