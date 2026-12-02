import "server-only";
import type { User } from "@supabase/supabase-js";
import { HttpError } from "./http";
import { getSupabase } from "./supabase";

export type AuthUser = { id: string; email: string; token: string };

/** Pengganti Depends(get_current_user): validasi Bearer token ke Supabase. */
export async function getCurrentUser(req: Request): Promise<AuthUser> {
  const header = req.headers.get("authorization") ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) {
    throw new HttpError(401, "Token tidak ditemukan");
  }

  const { data, error } = await getSupabase().auth.getUser(token);
  if (error || !data.user) {
    throw new HttpError(401, "Token tidak valid atau kadaluarsa");
  }
  return { id: data.user.id, email: data.user.email ?? "", token };
}

/** Pengganti UserProfile(...) di Python. */
export function toProfile(user: User) {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  return {
    id: user.id,
    email: user.email ?? "",
    full_name: (meta.full_name as string | undefined) ?? null,
    avatar_url: (meta.avatar_url as string | undefined) ?? null,
    created_at: user.created_at ? String(user.created_at) : null,
  };
}
