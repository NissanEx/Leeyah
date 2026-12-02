import { NextResponse } from "next/server";
import { google } from "googleapis";
import { getOAuthClient, unauthorized } from "@/lib/google-auth";

export async function POST() {
  const auth = await getOAuthClient();
  if (!auth) return unauthorized();

  const drive = google.drive({ version: "v3", auth });
  await drive.files.emptyTrash();

  return NextResponse.json({ ok: true });
}