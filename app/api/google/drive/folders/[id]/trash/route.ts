import { NextResponse } from "next/server";
import { google } from "googleapis";
import { getOAuthClient, unauthorized } from "@/lib/google-auth";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getOAuthClient();
  if (!auth) return unauthorized();

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const trashed = body?.trashed === false ? false : true;

  const drive = google.drive({ version: "v3", auth });
  await drive.files.update({ fileId: id, requestBody: { trashed } });

  return NextResponse.json({ ok: true, trashed });
}