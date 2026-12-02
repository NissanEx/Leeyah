import { NextResponse } from "next/server";
import { google } from "googleapis";
import { getOAuthClient, unauthorized } from "@/lib/google-auth";

export async function GET(req: Request) {
  const auth = await getOAuthClient();
  if (!auth) return unauthorized();

  const url = new URL(req.url);
  const includeTrashed = url.searchParams.get("trashed") === "true";

  const drive = google.drive({ version: "v3", auth });

  const [foldersRes, filesRes] = await Promise.all([
    drive.files.list({
      q: "mimeType='application/vnd.google-apps.folder' and trashed=false",
      fields: "files(id,name,parents)",
      pageSize: 1000,
    }),
    drive.files.list({
      q: includeTrashed
        ? "trashed=true and mimeType!='application/vnd.google-apps.folder'"
        : "trashed=false and mimeType!='application/vnd.google-apps.folder'",
      fields: "files(id,name,mimeType,parents,createdTime,modifiedTime,size)",
      pageSize: 1000,
    }),
  ]);

  const folders = foldersRes.data.files ?? [];
  const files = filesRes.data.files ?? [];

  const byId = new Map<string, { name: string; parent: string | null }>();
  for (const f of folders) {
    byId.set(f.id!, { name: f.name!, parent: f.parents?.[0] ?? null });
  }

  const buildPath = (parentId: string | null | undefined): string => {
    const parts: string[] = [];
    let cur: string | null = parentId ?? null;
    let guard = 0;
    while (cur && guard < 20) {
      const f = byId.get(cur);
      if (!f) break;
      parts.unshift(f.name);
      cur = f.parent;
      guard++;
    }
    return parts.join("/");
  };

  const result = files.map((f) => {
    const parentId = f.parents?.[0] ?? null;
    const folderPath = buildPath(parentId);
    return {
      id: f.id,
      name: f.name,
      title: folderPath ? `${folderPath}/${f.name}` : f.name,
      mimeType: f.mimeType,
      parents: f.parents ?? [],
      createdTime: f.createdTime,
      modifiedTime: f.modifiedTime,
      size: f.size,
    };
  });

  return NextResponse.json(result);
}
