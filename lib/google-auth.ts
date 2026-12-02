// lib/google-auth.ts
import { google } from "googleapis";
import { createClient } from "@/lib/supabase/server";

export const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/drive.file",
  "https://www.googleapis.com/auth/documents",
  "https://www.googleapis.com/auth/presentations",
];

export async function getOAuthClient() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: row, error } = await supabase
    .from("google_tokens")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !row) return null;

  const client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );

  /* ⚡ Schema pakai expires_at (ISO string), googleapis butuh ms */
  const expiryMs = row.expires_at
    ? new Date(row.expires_at).getTime()
    : undefined;

  client.setCredentials({
    access_token: row.access_token ?? undefined,
    refresh_token: row.refresh_token ?? undefined,
    expiry_date: expiryMs,
    scope: row.scope ?? undefined,
  });

  /* ⚡ Auto-refresh: kalau token expired, googleapis refresh pakai refresh_token
     dan kita simpan balik ke Supabase */
  client.on("tokens", async (newTokens) => {
    try {
      const patch: any = {
        updated_at: new Date().toISOString(),
      };
      if (newTokens.access_token) patch.access_token = newTokens.access_token;
      if (newTokens.expiry_date)
        patch.expires_at = new Date(newTokens.expiry_date).toISOString();
      if (newTokens.scope) patch.scope = newTokens.scope;

      await supabase
        .from("google_tokens")
        .update(patch)
        .eq("user_id", user.id);
    } catch (e) {
      console.error("[google-auth] refresh save error:", e);
    }
  });

  return client;
}

export function unauthorized() {
  return Response.json({ error: "not_connected" }, { status: 401 });
}