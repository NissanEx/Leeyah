import { NextResponse } from "next/server";
import { google } from "googleapis";
import { getOAuthClient, unauthorized } from "@/lib/google-auth";

function extractText(doc: any): string {
  const out: string[] = [];
  for (const el of doc.body?.content ?? []) {
    if (el.paragraph) {
      for (const p of el.paragraph.elements ?? []) {
        if (p.textRun?.content) out.push(p.textRun.content);
      }
    }
  }
  return out.join("");
}

export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getOAuthClient();
  if (!auth) return unauthorized();

  const { id } = await params;
  const drive = google.drive({ version: "v3", auth });

  const meta = await drive.files.get({
    fileId: id,
    fields: "id,name,mimeType,parents,createdTime,modifiedTime",
  });

  const mimeType = meta.data.mimeType ?? "";
  let content = "";

  if (mimeType === "application/vnd.google-apps.document") {
    const docs = google.docs({ version: "v1", auth });
    const doc = await docs.documents.get({ documentId: id });
    content = extractText(doc.data);
  } else if (mimeType === "text/plain" || mimeType === "text/markdown") {
    const file = await drive.files.get(
      { fileId: id, alt: "media" },
      { responseType: "text" } as any
    );
    content = typeof file.data === "string" ? file.data : String(file.data);
  }

  return NextResponse.json({
    id,
    title: meta.data.name,
    content,
    mimeType,
    parents: meta.data.parents ?? [],
    createdTime: meta.data.createdTime,
    modifiedTime: meta.data.modifiedTime,
  });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getOAuthClient();
  if (!auth) return unauthorized();

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const { title, content, parentId } = body ?? {};

  const drive = google.drive({ version: "v3", auth });

  if (title !== undefined || parentId !== undefined) {
    const updateBody: any = {};
    if (title !== undefined) {
      updateBody.name = String(title).split("/").pop() || String(title);
    }

    const reqInit: any = {
      fileId: id,
      requestBody: updateBody,
      fields: "id, name, parents",
    };
    if (parentId !== undefined && parentId !== null) {
      reqInit.addParents = parentId;
      reqInit.removeParents = "root";
    }

    await drive.files.update(reqInit);
  }

  if (typeof content === "string") {
    const meta = await drive.files.get({
      fileId: id,
      fields: "mimeType",
    });
    const mimeType = meta.data.mimeType ?? "";

    if (mimeType === "application/vnd.google-apps.document") {
      const docs = google.docs({ version: "v1", auth });
      const current = await docs.documents.get({ documentId: id });
      const contents = current.data.body?.content ?? [];
      const lastEnd = contents[contents.length - 1]?.endIndex ?? 1;

      const requests: any[] = [];
      if (lastEnd > 2) {
        requests.push({
          deleteContentRange: {
            range: { startIndex: 1, endIndex: lastEnd - 1 },
          },
        });
      }

      /* ⚡ Convert markdown content */
      if (content) {
        const { markdownToDocsRequests } = await import("@/lib/markdown-to-gdocs");
        const mdRequests = markdownToDocsRequests(content);
        requests.push(...mdRequests);
      }

      if (requests.length) {
        try {
          await docs.documents.batchUpdate({
            documentId: id,
            requestBody: { requests },
          });
        } catch (err) {
          console.warn("[google/docs/:id] markdown update failed, fallback plain:", err);
          /* Fallback: hapus dulu, insert plain */
          const fallback: any[] = [];
          if (lastEnd > 2) {
            fallback.push({
              deleteContentRange: {
                range: { startIndex: 1, endIndex: lastEnd - 1 },
              },
            });
          }
          if (content) {
            fallback.push({
              insertText: { location: { index: 1 }, text: content },
            });
          }
          if (fallback.length) {
            await docs.documents.batchUpdate({
              documentId: id,
              requestBody: { requests: fallback },
            });
          }
        }
      }
    } else if (mimeType === "text/plain" || mimeType === "text/markdown") {
      await drive.files.update({
        fileId: id,
        media: { mimeType: "text/plain", body: content },
      });
    }
  }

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