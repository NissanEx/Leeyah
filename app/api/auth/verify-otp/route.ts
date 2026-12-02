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
  const token = requireString(body.token, "Kode");

  const { data, error } = await getSupabase().auth.verifyOtp({
    email,
    token,
    type: "signup",
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("expired")) {
      throw new HttpError(
        400,
        "Kode sudah kadaluarsa. Klik 'Kirim ulang kode'."
      );
    }
    if (msg.includes("invalid") || msg.includes("incorrect")) {
      throw new HttpError(400, "Kode salah, coba lagi.");
    }
    throw new HttpError(400, `Verifikasi gagal: ${error.message}`);
  }
  if (!data.user || !data.session) {
    throw new HttpError(400, "Verifikasi gagal");
  }

  return NextResponse.json({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
    user: toProfile(data.user),
  });
});
