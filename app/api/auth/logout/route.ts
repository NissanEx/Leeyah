import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/server/auth";
import { handle } from "@/lib/server/http";

export const POST = handle(async (req) => {
  await getCurrentUser(req);
  return NextResponse.json({ ok: true, message: "Logout berhasil" });
});
