import { NextResponse } from "next/server";
import { toProfile } from "@/lib/server/auth";
import {
  HttpError,
  handle,
  readJson,
  requireEmail,
  requireString,
} from "@/lib/server/http";
import { getSupabase } from "@/lib/server/supabase";

export const POST = handle(async (req) => {
  const body = await readJson(req);
  const email = requireEmail(body.email);
  const password = requireString(body.password, "Password");

  const { data, error } = await getSupabase().auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("not confirmed")) {
      throw new HttpError(
        403,
        "Email belum diverifikasi. Cek inbox untuk kode OTP."
      );
    }
    throw new HttpError(401, "Email atau password salah");
  }
  if (!data.user || !data.session) throw new HttpError(401, "Login gagal");

  return NextResponse.json({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
    user: toProfile(data.user),
  });
});
