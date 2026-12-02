import { NextResponse } from "next/server";
import { getCurrentUser, toProfile } from "@/lib/server/auth";
import { HttpError, handle } from "@/lib/server/http";
import { getSupabaseAdmin } from "@/lib/server/supabase";

export const GET = handle(async (req) => {
  const user = await getCurrentUser(req);

  const { data, error } = await getSupabaseAdmin().auth.admin.getUserById(
    user.id
  );
  if (error || !data.user) {
    throw new HttpError(
      404,
      error ? `User tidak ditemukan: ${error.message}` : "User tidak ditemukan"
    );
  }

  return NextResponse.json(toProfile(data.user));
});
