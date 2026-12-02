import { NextResponse } from "next/server";
import { HttpError, handle, readJson, requireEmail } from "@/lib/server/http";
import { getSupabase } from "@/lib/server/supabase";

export const POST = handle(async (req) => {
  const body = await readJson(req);
  const email = requireEmail(body.email);

  const { error } = await getSupabase().auth.resend({ type: "signup", email });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("rate") || msg.includes("too many")) {
      throw new HttpError(
        429,
        "Terlalu banyak permintaan. Tunggu 1 menit lalu coba lagi."
      );
    }
    throw new HttpError(400, `Gagal kirim ulang: ${error.message}`);
  }

  return NextResponse.json({
    ok: true,
    message: "Kode verifikasi baru telah dikirim ke email kamu.",
  });
});
