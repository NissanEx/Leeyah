import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const code = req.nextUrl.searchParams.get("code");
  const errorParam = req.nextUrl.searchParams.get("error");

  if (errorParam) {
    return NextResponse.redirect(
      new URL(`/settings/integrations?error=${errorParam}`, baseUrl)
    );
  }

  if (!code) {
    return NextResponse.redirect(
      new URL("/settings/integrations?error=no_code", baseUrl)
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login", baseUrl));
  }

  try {
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );

    const { tokens } = await oauth2Client.getToken(code);

    if (!tokens.refresh_token) {
      return NextResponse.redirect(
        new URL("/settings/integrations?error=no_refresh_token", baseUrl)
      );
    }

    const { error: upsertError } = await supabase
      .from("google_tokens")
      .upsert(
        {
          user_id: user.id,
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token,
          expires_at: tokens.expiry_date
            ? new Date(tokens.expiry_date).toISOString()
            : null,
          scope: tokens.scope,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }        // ⚡ penting supaya tidak duplicate
      );

    if (upsertError) {
      console.error("[google/callback] upsert error:", upsertError);
      return NextResponse.redirect(
        new URL("/settings/integrations?error=db_error", baseUrl)
      );
    }

    return NextResponse.redirect(
      new URL("/settings/integrations?connected=google", baseUrl)
    );
  } catch (err: any) {
    console.error("[google/callback] error:", err);
    return NextResponse.redirect(
      new URL("/settings/integrations?error=oauth_failed", baseUrl)
    );
  }
}