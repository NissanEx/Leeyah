import { createClient } from "@/lib/supabase/client";

/* ============================================================
   TYPES
   ============================================================ */
export type MemberRole = "admin" | "moderator" | "member";
export type ActivityType = "mention" | "payment" | "join" | "update" | "post";

export type CommunityCategory =
  | "general"
  | "design"
  | "development"
  | "research"
  | "startup"
  | "marketing"
  | "education"
  | "gaming"
  | "art"
  | "music";

export type CommunityVisibility = "public" | "private";

export type Community = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  coverUrl: string | null;
  adminId: string;
  category: CommunityCategory;
  visibility: CommunityVisibility;
  createdAt: string;
};

export type CommunityMember = {
  id: string;
  communityId: string;
  userId: string;
  role: MemberRole;
  joinedAt: string;
  profile?: {
    name: string;
    avatarUrl: string | null;
    initials: string;
  };
};

export type CommunityActivity = {
  id: string;
  communityId: string;
  actorId: string | null;
  type: ActivityType;
  content: string | null;
  metadata: Record<string, any> | null;
  createdAt: string;
  actor?: {
    name: string;
    avatarUrl: string | null;
    initials: string;
  };
};

export type CommunityDetail = {
  community: Community;
  members: CommunityMember[];
  activities: CommunityActivity[];
  memberCount: number;
  isMember: boolean;
  isAdmin: boolean;
  currentUserId: string | null;
};

export type CommunityPost = {
  id: string;
  communityId: string;
  authorId: string;
  title: string | null;
  content: string;
  attachments: PostAttachment[];
  createdAt: string;
  updatedAt: string;
  author?: {
    name: string;
    avatarUrl: string | null;
    initials: string;
  };
};

export type PostAttachment = {
  url: string;
  name: string;
  size: number;
  type: string;
};

export type CommunitySchedule = {
  id: string;
  communityId: string;
  title: string;
  description: string | null;
  location: string | null;
  startAt: string;
  endAt: string;
  createdBy: string | null;
  createdAt: string;
};

/* ============================================================
   HELPERS
   ============================================================ */
function initialsOf(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

async function generateUniqueSlug(
  supabase: ReturnType<typeof createClient>,
  baseSlug: string
): Promise<string> {
  let slug = baseSlug || "community";
  let suffix = 0;

  while (suffix < 50) {
    const candidate = suffix === 0 ? slug : `${slug}-${suffix}`;
    const { data } = await supabase
      .from("communities")
      .select("id")
      .eq("slug", candidate)
      .maybeSingle();
    if (!data) return candidate;
    suffix++;
  }

  return `${slug}-${Date.now().toString(36)}`;
}

function mapCommunity(r: any): Community {
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    description: r.description,
    coverUrl: r.cover_url,
    adminId: r.admin_id,
    category: r.category ?? "general",
    visibility: r.visibility ?? "public",
    createdAt: r.created_at,
  };
}

/* ============================================================
   LIST
   ============================================================ */
export async function listCommunities(): Promise<Community[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("communities")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []).map(mapCommunity);
}

/* ============================================================
   GET DETAIL
   ============================================================ */
export async function getCommunityDetail(
  idOrSlug: string
): Promise<CommunityDetail | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isUuid = /^[0-9a-f-]{36}$/i.test(idOrSlug);

  const { data: communityRow, error: cErr } = await supabase
    .from("communities")
    .select("*")
    .eq(isUuid ? "id" : "slug", idOrSlug)
    .maybeSingle();

  if (cErr) throw cErr;
  if (!communityRow) return null;

  const community = mapCommunity(communityRow);

  /* Members */
  const { data: memberRows } = await supabase
    .from("community_members")
    .select("id, community_id, user_id, role, joined_at")
    .eq("community_id", community.id)
    .order("joined_at", { ascending: true });

  const memberIds = (memberRows ?? []).map((m: any) => m.user_id);
  let profileMap = new Map<string, any>();

  if (memberIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, avatar_url")
      .in("id", memberIds);
    (profiles ?? []).forEach((p: any) => profileMap.set(p.id, p));
  }

  const members: CommunityMember[] = (memberRows ?? []).map((m: any) => {
    const p = profileMap.get(m.user_id);
    const name = p?.full_name ?? "Anonim";
    return {
      id: m.id,
      communityId: m.community_id,
      userId: m.user_id,
      role: m.role,
      joinedAt: m.joined_at,
      profile: {
        name,
        avatarUrl: p?.avatar_url ?? null,
        initials: initialsOf(name),
      },
    };
  });

  /* Activities */
  const { data: actRows } = await supabase
    .from("community_activities")
    .select("*")
    .eq("community_id", community.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const actorIds = Array.from(
    new Set((actRows ?? []).map((a: any) => a.actor_id).filter(Boolean))
  );
  let actorMap = new Map<string, any>();
  if (actorIds.length > 0) {
    const { data: actors } = await supabase
      .from("profiles")
      .select("id, full_name, avatar_url")
      .in("id", actorIds);
    (actors ?? []).forEach((p: any) => actorMap.set(p.id, p));
  }

  const activities: CommunityActivity[] = (actRows ?? []).map((a: any) => {
    const p = actorMap.get(a.actor_id);
    const name = p?.full_name ?? "System";
    return {
      id: a.id,
      communityId: a.community_id,
      actorId: a.actor_id,
      type: a.type,
      content: a.content,
      metadata: a.metadata,
      createdAt: a.created_at,
      actor: {
        name,
        avatarUrl: p?.avatar_url ?? null,
        initials: initialsOf(name),
      },
    };
  });

  const isMember = !!user && members.some((m) => m.userId === user.id);
  const isAdmin = !!user && community.adminId === user.id;

  return {
    community,
    members,
    activities,
    memberCount: members.length,
    isMember,
    isAdmin,
    currentUserId: user?.id ?? null,
  };
}

/* ============================================================
   CREATE
   ============================================================ */
export async function createCommunity(input: {
  name: string;
  description?: string;
  coverUrl?: string;
  category?: CommunityCategory;
  visibility?: CommunityVisibility;
}): Promise<Community> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Belum login");

  const name = input.name.trim();
  if (!name) throw new Error("Nama komunitas wajib diisi");

  const baseSlug = slugify(name);
  const slug = await generateUniqueSlug(supabase, baseSlug);

  const { data, error } = await supabase
    .from("communities")
    .insert({
      name,
      slug,
      description: input.description?.trim() || null,
      cover_url: input.coverUrl || null,
      admin_id: user.id,
      category: input.category ?? "general",
      visibility: input.visibility ?? "public",
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error("Nama komunitas sudah dipakai, coba nama lain");
    }
    throw error;
  }

  await supabase.from("community_members").insert({
    community_id: data.id,
    user_id: user.id,
    role: "admin",
  });

  await supabase.from("community_activities").insert({
    community_id: data.id,
    actor_id: user.id,
    type: "update",
    content: "Created the community",
  });

  return mapCommunity(data);
}

/* ============================================================
   UPDATE
   ============================================================ */
export async function updateCommunity(
  communityId: string,
  input: {
    name?: string;
    description?: string;
    coverUrl?: string;
    category?: CommunityCategory;
    visibility?: CommunityVisibility;
  }
): Promise<Community> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Belum login");

  const patch: Record<string, any> = {};

  if (input.name !== undefined) {
    const name = input.name.trim();
    if (!name) throw new Error("Nama tidak boleh kosong");
    patch.name = name;
    const baseSlug = slugify(name);
    const slug = await generateUniqueSlug(supabase, baseSlug);
    patch.slug = slug;
  }

  if (input.description !== undefined)
    patch.description = input.description.trim() || null;
  if (input.coverUrl !== undefined) patch.cover_url = input.coverUrl || null;
  if (input.category !== undefined) patch.category = input.category;
  if (input.visibility !== undefined) patch.visibility = input.visibility;

  if (Object.keys(patch).length === 0) {
    throw new Error("Tidak ada yang diubah");
  }

  const { data, error } = await supabase
    .from("communities")
    .update(patch)
    .eq("id", communityId)
    .eq("admin_id", user.id)
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error("Nama sudah dipakai, coba nama lain");
    }
    throw error;
  }

  await supabase.from("community_activities").insert({
    community_id: communityId,
    actor_id: user.id,
    type: "update",
    content: "Updated the community details",
  });

  return mapCommunity(data);
}

/* ============================================================
   DELETE
   ============================================================ */
export async function deleteCommunity(communityId: string): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Belum login");

  const { error } = await supabase
    .from("communities")
    .delete()
    .eq("id", communityId)
    .eq("admin_id", user.id);

  if (error) throw error;
}

/* ============================================================
   JOIN / LEAVE
   ============================================================ */
export async function joinCommunity(communityId: string): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Belum login");

  const { error } = await supabase.from("community_members").insert({
    community_id: communityId,
    user_id: user.id,
    role: "member",
  });
  if (error) throw error;

  await supabase.from("community_activities").insert({
    community_id: communityId,
    actor_id: user.id,
    type: "join",
    content: "Joined the community",
  });
}

export async function leaveCommunity(communityId: string): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Belum login");

  const { error } = await supabase
    .from("community_members")
    .delete()
    .eq("community_id", communityId)
    .eq("user_id", user.id);

  if (error) throw error;
}

/* ============================================================
   MEMBERS
   ============================================================ */
export async function updateMemberRole(
  memberId: string,
  role: MemberRole
): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("community_members")
    .update({ role })
    .eq("id", memberId);
  if (error) throw error;
}

export async function kickMember(memberId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("community_members")
    .delete()
    .eq("id", memberId);
  if (error) throw error;
}

/* ============================================================
   UPLOAD COVER
   ============================================================ */
export async function uploadCoverImage(file: File): Promise<string> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Belum login");

  const MAX_SIZE = 5 * 1024 * 1024;
  if (file.size > MAX_SIZE) {
    throw new Error("Gambar terlalu besar (max 5MB)");
  }

  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (!allowedTypes.includes(file.type)) {
    throw new Error("Format harus JPG, PNG, WEBP, atau GIF");
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const fileName = `${user.id}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("community-covers")
    .upload(fileName, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage
    .from("community-covers")
    .getPublicUrl(fileName);

  return data.publicUrl;
}

/* ============================================================
   POSTS
   ============================================================ */
export async function getCommunityPosts(
  communityId: string
): Promise<CommunityPost[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("community_posts")
    .select("*")
    .eq("community_id", communityId)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw error;
  const rows = data ?? [];

  const authorIds = Array.from(new Set(rows.map((r: any) => r.author_id)));
  let profileMap = new Map<string, any>();

  if (authorIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, avatar_url")
      .in("id", authorIds);
    (profiles ?? []).forEach((p: any) => profileMap.set(p.id, p));
  }

  return rows.map((r: any) => {
    const p = profileMap.get(r.author_id);
    const name = p?.full_name ?? "Anonim";
    return {
      id: r.id,
      communityId: r.community_id,
      authorId: r.author_id,
      title: r.title ?? null,
      content: r.content,
      attachments: Array.isArray(r.attachments) ? r.attachments : [],
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      author: {
        name,
        avatarUrl: p?.avatar_url ?? null,
        initials: initialsOf(name),
      },
    };
  });
}

export async function createCommunityPost(
  communityId: string,
  input: {
    title?: string;
    content: string;
    attachments?: PostAttachment[];
  }
): Promise<CommunityPost> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Belum login");

  const content = input.content.trim();
  if (!content) throw new Error("Konten tidak boleh kosong");

  const { data, error } = await supabase
    .from("community_posts")
    .insert({
      community_id: communityId,
      author_id: user.id,
      title: input.title?.trim() || null,
      content,
      attachments: input.attachments ?? [],
    })
    .select("*")
    .single();

  if (error) throw error;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  const name = profile?.full_name ?? "You";

  return {
    id: data.id,
    communityId: data.community_id,
    authorId: data.author_id,
    title: data.title,
    content: data.content,
    attachments: Array.isArray(data.attachments) ? data.attachments : [],
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    author: {
      name,
      avatarUrl: profile?.avatar_url ?? null,
      initials: initialsOf(name),
    },
  };
}

export async function deleteCommunityPost(postId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("community_posts")
    .delete()
    .eq("id", postId);
  if (error) throw error;
}

/* ============================================================
   UPLOAD POST ATTACHMENT
   ============================================================ */
export async function uploadPostAttachment(
  file: File
): Promise<PostAttachment> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Belum login");

  const MAX_SIZE = 10 * 1024 * 1024;
  if (file.size > MAX_SIZE) {
    throw new Error(`File "${file.name}" terlalu besar (max 10MB)`);
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const fileName = `${user.id}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from("community-post-attachments")
    .upload(fileName, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type || "application/octet-stream",
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage
    .from("community-post-attachments")
    .getPublicUrl(fileName);

  return {
    url: data.publicUrl,
    name: file.name,
    size: file.size,
    type: file.type || "application/octet-stream",
  };
}

/* ============================================================
   SCHEDULES
   ============================================================ */
export async function getCommunitySchedules(
  communityId: string
): Promise<CommunitySchedule[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("community_schedules")
    .select("*")
    .eq("community_id", communityId)
    .order("start_at", { ascending: true });

  if (error) throw error;
  return (data ?? []).map((r: any) => ({
    id: r.id,
    communityId: r.community_id,
    title: r.title,
    description: r.description,
    location: r.location,
    startAt: r.start_at,
    endAt: r.end_at,
    createdBy: r.created_by,
    createdAt: r.created_at,
  }));
}

export async function createCommunitySchedule(input: {
  communityId: string;
  title: string;
  description?: string;
  location?: string;
  startAt: string;
  endAt: string;
}): Promise<CommunitySchedule> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Belum login");

  const title = input.title.trim();
  if (!title) throw new Error("Judul wajib diisi");
  if (new Date(input.endAt) <= new Date(input.startAt)) {
    throw new Error("Waktu selesai harus setelah waktu mulai");
  }

  const { data, error } = await supabase
    .from("community_schedules")
    .insert({
      community_id: input.communityId,
      title,
      description: input.description?.trim() || null,
      location: input.location?.trim() || null,
      start_at: input.startAt,
      end_at: input.endAt,
      created_by: user.id,
    })
    .select("*")
    .single();

  if (error) throw error;

  await supabase.from("calendar_events").insert({
    user_id: user.id,
    community_id: input.communityId,
    title,
    description: input.description?.trim() || null,
    location: input.location?.trim() || null,
    start_at: input.startAt,
    end_at: input.endAt,
    color: "blue",
    category: "meeting",
  });

  await supabase.from("community_activities").insert({
    community_id: input.communityId,
    actor_id: user.id,
    type: "post",
    content: `Scheduled: ${title}`,
  });

  return {
    id: data.id,
    communityId: data.community_id,
    title: data.title,
    description: data.description,
    location: data.location,
    startAt: data.start_at,
    endAt: data.end_at,
    createdBy: data.created_by,
    createdAt: data.created_at,
  };
}

export async function deleteCommunitySchedule(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("community_schedules")
    .delete()
    .eq("id", id);
  if (error) throw error;
}