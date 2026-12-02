import { NextResponse } from "next/server";
import { google } from "googleapis";
import { getOAuthClient, unauthorized } from "@/lib/google-auth";

export async function GET(req: Request) {
  const auth = await getOAuthClient();
  if (!auth) return unauthorized();

  const url = new URL(req.url);
  const nameFilter = url.searchParams.get("name");
  const parentFilterRaw = url.searchParams.get("parentId");
  const includeTrashed = url.searchParams.get("trashed") === "true";

  const drive = google.drive({ version: "v3", auth });
  const res = await drive.files.list({
    q: includeTrashed
      ? "mimeType='application/vnd.google-apps.folder' and trashed=true"
      : "mimeType='application/vnd.google-apps.folder' and trashed=false",
    fields: "files(id,name,parents,createdTime,modifiedTime)",
    pageSize: 1000,
  });

  let folders = (res.data.files ?? []).map((f) => ({
    id: f.id,
    name: f.name,
    parent_id: f.parents?.[0] ?? null,
    createdTime: f.createdTime,
    modifiedTime: f.modifiedTime,
  }));

  if (nameFilter) folders = folders.filter((f) => f.name === nameFilter);
  if (parentFilterRaw !== null) {
    const target = parentFilterRaw === "" ? null : parentFilterRaw;
    folders = folders.filter((f) => f.parent_id === target);
  }

  return NextResponse.json(folders);
}

export async function POST(req: Request) {
  const auth = await getOAuthClient();
  if (!auth) return unauthorized();

  const { name, parentId } = await req.json();
  if (!name) return NextResponse.json({ error: "name required" }, { status: 400 });

  const drive = google.drive({ version: "v3", auth });
  const created = await drive.files.create({
    requestBody: {
      name,
      mimeType: "application/vnd.google-apps.folder",
      parents: parentId ? [parentId] : undefined,
    },
    fields: "id,name,parents,createdTime,modifiedTime",
  });

  return NextResponse.json({
    id: created.data.id,
    name: created.data.name,
    parent_id: created.data.parents?.[0] ?? null,
    createdTime: created.data.createdTime,
    modifiedTime: created.data.modifiedTime,
  });
}
