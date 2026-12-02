import { NextResponse } from "next/server";
import { google } from "googleapis";
import { getOAuthClient, unauthorized } from "@/lib/google-auth";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getOAuthClient();
  if (!auth) return unauthorized();

  const { id } = await params;
  const { name } = await req.json();
  if (!name) return NextResponse.json({ error: "name required" }, { status: 400 });

  const drive = google.drive({ version: "v3", auth });
  await drive.files.update({ fileId: id, requestBody: { name } });

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getOAuthClient();
  if (!auth) return unauthorized();

  const { id } = await params;
  const drive = google.drive({ version: "v3", auth });
  await drive.files.delete({ fileId: id });

  return NextResponse.json({ ok: true });
}