import { NextResponse } from "next/server";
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
  const fullName = typeof body.full_name === "string" ? body.full_name : "";

  const { data, error } = await getSupabase().auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });
  if (error) throw new HttpError(400, `Gagal daftar: ${error.message}`);

  // Kasus 1: Supabase minta verifikasi email (session = null)
  if (data.user && !data.session) {
    return NextResponse.json({
      requires_verification: true,
      email,
      message: "Registrasi berhasil, cek email untuk kode verifikasi.",
    });
  }

  // Kasus 2: auto-login
  if (data.user && data.session) {
    return NextResponse.json({
      requires_verification: false,
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      user: {
        id: data.user.id,
        email: data.user.email ?? "",
        full_name: fullName || null,
      },
    });
  }

  throw new HttpError(400, "Registrasi gagal, coba lagi.");
});
