import { createClient } from "@/lib/supabase/client";

export type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  display_name: string | null;
  phone: string | null;
  mobile: string | null;
  gender: "male" | "female" | "other" | null;
  birth_date: string | null;
  location: string | null;
  bio: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  updated_at: string | null;
};

const AVATAR_BUCKET = "avatars";
const COVER_BUCKET = "covers";

/* ============================================================
   GET PROFILE
   ============================================================ */
export async function getProfile(userId: string): Promise<Profile | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    console.error("[Profile] get error:", error);
    throw error;
  }
  return data as Profile | null;
}

/* ============================================================
   UPDATE PROFILE (text fields)
   ============================================================ */
export async function updateProfile(
  userId: string,
  patch: Partial<Profile>
): Promise<Profile> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("profiles")
    .upsert({ id: userId, ...patch, updated_at: new Date().toISOString() })
    .select()
    .single();

  if (error) {
    console.error("[Profile] update error:", error);
    throw error;
  }
  return data as Profile;
}

/* ============================================================
   UPLOAD FOTO / COVER
   ============================================================ */
export async function uploadProfileImage(
  userId: string,
  file: File,
  kind: "avatar" | "cover"
): Promise<string> {
  const supabase = createClient();
  const bucket = kind === "avatar" ? AVATAR_BUCKET : COVER_BUCKET;
  const ext = file.name.split(".").pop() || "jpg";
  const path = `${userId}/${kind}-${Date.now()}.${ext}`;

  const { error: uploadErr } = await supabase.storage
    .from(bucket)
    .upload(path, file, { upsert: true, cacheControl: "3600" });

  if (uploadErr) {
    console.error("[Profile] upload error:", uploadErr);
    throw uploadErr;
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

/* ============================================================
   DELETE FOTO / COVER
   ============================================================ */
export async function deleteProfileImage(
  userId: string,
  kind: "avatar" | "cover"
): Promise<void> {
  const supabase = createClient();
  const bucket = kind === "avatar" ? AVATAR_BUCKET : COVER_BUCKET;

  const { data: list } = await supabase.storage.from(bucket).list(userId);
  if (!list || list.length === 0) return;

  const prefix = kind === "avatar" ? "avatar-" : "cover-";
  const targets = list
    .filter((f) => f.name.startsWith(prefix))
    .map((f) => `${userId}/${f.name}`);

  if (targets.length === 0) return;

  const { error } = await supabase.storage.from(bucket).remove(targets);
  if (error) {
    console.error("[Profile] delete image error:", error);
    throw error;
  }
}