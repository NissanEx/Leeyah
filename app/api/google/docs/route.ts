import { NextResponse } from "next/server";
import { google } from "googleapis";
import { getOAuthClient, unauthorized } from "@/lib/google-auth";

/* ============================================================
   HELPER — Set public viewer (biar iframe preview bisa jalan)
   ============================================================ */
async function setPublicViewer(
  drive: ReturnType<typeof google.drive>,
  fileId: string
) {
  try {
    await drive.permissions.create({
      fileId,
      requestBody: {
        role: "reader",
        type: "anyone",
      },
    });
  } catch (err) {
    console.warn("[google/docs] set permission failed:", err);
  }
}

/* ============================================================
   PARSE markdown → struktur slide
   ============================================================ */
type ParsedSlide = {
  title: string;
  body: string; // gabungan bullet points / paragraph
};

function parseMarkdownToSlides(markdown: string): ParsedSlide[] {
  const text = markdown.replace(/\\n/g, "\n").trim();
  if (!text) return [{ title: "Slide", body: "" }];

  /* Split per H1 (# ) atau H2 (## ) */
  const lines = text.split("\n");
  const blocks: string[][] = [];
  let current: string[] = [];

  for (const line of lines) {
    if (/^#{1,2}\s+/.test(line)) {
      if (current.length > 0) blocks.push(current);
      current = [line];
    } else {
      current.push(line);
    }
  }
  if (current.length > 0) blocks.push(current);

  const slides: ParsedSlide[] = [];

  for (const block of blocks) {
    if (block.length === 0) continue;

    const firstLine = block[0];
    const headingMatch = firstLine.match(/^#{1,2}\s+(.+)$/);

    if (headingMatch) {
      const title = headingMatch[1]
        .replace(/^Slide\s+\d+\s*[:.\-]\s*/i, "")
        .trim();

      const bodyLines = block.slice(1).filter((l) => l.trim());
      const body = bodyLines
        .map((l) => {
          /* Bullet */
          const bullet = l.match(/^\s*[-*+]\s+(.+)$/);
          if (bullet) return `• ${bullet[1].trim()}`;
          /* Numbered */
          const num = l.match(/^\s*\d+\.\s+(.+)$/);
          if (num) return `• ${num[1].trim()}`;
          return l.trim();
        })
        .join("\n");

      slides.push({ title, body });
    } else {
      /* Tidak ada heading — seluruh block jadi 1 slide */
      const nonEmpty = block.filter((l) => l.trim());
      if (nonEmpty.length === 0) continue;

      const title = nonEmpty[0]
        .replace(/^#+\s*/, "")
        .trim()
        .slice(0, 100);
      const body = nonEmpty
        .slice(1)
        .map((l) => {
          const bullet = l.match(/^\s*[-*+]\s+(.+)$/);
          if (bullet) return `• ${bullet[1].trim()}`;
          const num = l.match(/^\s*\d+\.\s+(.+)$/);
          if (num) return `• ${num[1].trim()}`;
          return l.trim();
        })
        .join("\n");

      slides.push({ title, body });
    }
  }

  if (slides.length === 0) {
    return [{ title: "Slide", body: text.slice(0, 500) }];
  }

  /* Max 20 slide biar tidak kepanjangan */
  return slides.slice(0, 20);
}

/* ============================================================
   POPULATE slides dengan konten dari markdown
   ============================================================ */
async function populateSlides(
  slides: ReturnType<typeof google.slides>,
  presentationId: string,
  markdown: string
) {
  const parsed = parseMarkdownToSlides(markdown);
  if (parsed.length === 0) return;

  /* ═══ Step 1: Get presentation — dapat slide default + placeholder IDs ═══ */
  const pres = await slides.presentations.get({ presentationId });
  const existingSlides = pres.data.slides ?? [];

  /* ═══ Step 2: Build requests ═══ */
  const requests: any[] = [];

  /* Slide pertama: pakai slide default yang sudah ada */
  const firstSlide = existingSlides[0];
  const firstSlideId = firstSlide?.objectId;

  if (firstSlideId && parsed[0]) {
    /* Cari placeholder TITLE & BODY di slide pertama */
    const titlePh = firstSlide.pageElements?.find((el) => {
      const type = el.shape?.placeholder?.type;
      return type === "TITLE" || type === "CENTERED_TITLE";
    });
    const bodyPh = firstSlide.pageElements?.find(
      (el) => el.shape?.placeholder?.type === "BODY"
    );

    if (titlePh?.objectId) {
      requests.push({
        insertText: {
          objectId: titlePh.objectId,
          text: parsed[0].title || " ",
          insertionIndex: 0,
        },
      });
    }
    if (bodyPh?.objectId && parsed[0].body) {
      requests.push({
        insertText: {
          objectId: bodyPh.objectId,
          text: parsed[0].body,
          insertionIndex: 0,
        },
      });
    }
  }

  /* Slide kedua dan seterusnya: createSlide dengan placeholder mapping */
  for (let i = 1; i < parsed.length; i++) {
    const slideData = parsed[i];
    const slideObjId = `slide_${i}_auto`;
    const titleObjId = `slide_${i}_title_auto`;
    const bodyObjId = `slide_${i}_body_auto`;

    requests.push({
      createSlide: {
        objectId: slideObjId,
        insertionIndex: i,
        slideLayoutReference: {
          predefinedLayout: "TITLE_AND_BODY",
        },
        placeholderIdMappings: [
          {
            layoutPlaceholder: { type: "TITLE", index: 0 },
            objectId: titleObjId,
          },
          {
            layoutPlaceholder: { type: "BODY", index: 0 },
            objectId: bodyObjId,
          },
        ],
      },
    });

    requests.push({
      insertText: {
        objectId: titleObjId,
        text: slideData.title || " ",
        insertionIndex: 0,
      },
    });

    if (slideData.body) {
      requests.push({
        insertText: {
          objectId: bodyObjId,
          text: slideData.body,
          insertionIndex: 0,
        },
      });
    }
  }

  if (requests.length === 0) return;

  /* ═══ Step 3: Execute batchUpdate ═══ */
  await slides.presentations.batchUpdate({
    presentationId,
    requestBody: { requests },
  });
}

/* ============================================================
   POST — create Docs / Slides / text file
   ============================================================ */
export async function POST(req: Request) {
  const auth = await getOAuthClient();
  if (!auth) return unauthorized();

  const body = await req.json().catch(() => ({}));
  const {
    title,
    content = "",
    type = "word",
    parentId,
    mimeType,
  } = body ?? {};

  if (!title || typeof title !== "string") {
    return NextResponse.json({ error: "title required" }, { status: 400 });
  }

  const drive = google.drive({ version: "v3", auth });

  /* ═══════════════════════════════════════════════
     GOOGLE SLIDES (PPT)
     ═══════════════════════════════════════════════ */
  if (type === "ppt") {
    const slides = google.slides({ version: "v1", auth });
    const created = await slides.presentations.create({
      requestBody: { title },
    });
    const id = created.data.presentationId!;

    /* ⚡ ISI KONTEN KE SLIDE */
    if (content && String(content).trim()) {
      try {
        await populateSlides(slides, id, String(content));
      } catch (err) {
        console.warn("[google/docs] populate slides failed:", err);
        /* Non-fatal — minimal presentasi kosong tetap dibuat */
      }
    }

    /* Pindah ke folder target */
    if (parentId) {
      await drive.files.update({
        fileId: id,
        addParents: parentId,
        removeParents: "root",
        fields: "id, parents",
      });
    }

    /* Set public viewer */
    await setPublicViewer(drive, id);

    return NextResponse.json({
      id,
      title,
      content,
      type: "ppt",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }

  /* ═══════════════════════════════════════════════
     PLAIN TEXT (code file)
     ═══════════════════════════════════════════════ */
  if (type === "code" || mimeType === "text/plain") {
    const created = await drive.files.create({
      requestBody: {
        name: title,
        mimeType: "text/plain",
        parents: parentId ? [parentId] : undefined,
      },
      media: {
        mimeType: "text/plain",
        body: content || "",
      },
      fields: "id, name, parents, createdTime, modifiedTime",
    });

    const id = created.data.id!;

    await setPublicViewer(drive, id);

    return NextResponse.json({
      id,
      title,
      content,
      type: "code",
      created_at: created.data.createdTime ?? new Date().toISOString(),
      updated_at: created.data.modifiedTime ?? new Date().toISOString(),
    });
  }

  /* ═══════════════════════════════════════════════
     GOOGLE DOCS (Word) — default
     ═══════════════════════════════════════════════ */
  const docs = google.docs({ version: "v1", auth });
  const created = await docs.documents.create({
    requestBody: { title },
  });
  const id = created.data.documentId!;

  /* ⚡ Isi konten awal — convert markdown → styled Google Docs */
  if (content) {
    const { markdownToDocsRequests } = await import(
      "@/lib/markdown-to-gdocs"
    );
    const requests = markdownToDocsRequests(String(content));

    if (requests.length > 0) {
      try {
        await docs.documents.batchUpdate({
          documentId: id,
          requestBody: { requests },
        });
      } catch (err) {
        console.warn(
          "[google/docs] markdown batchUpdate failed, fallback plain:",
          err
        );
        /* Fallback ke plain text kalau converter gagal */
        await docs.documents.batchUpdate({
          documentId: id,
          requestBody: {
            requests: [
              {
                insertText: {
                  location: { index: 1 },
                  text: String(content),
                },
              },
            ],
          },
        });
      }
    }
  }

  /* Pindah ke folder target */
  if (parentId) {
    await drive.files.update({
      fileId: id,
      addParents: parentId,
      removeParents: "root",
      fields: "id, parents",
    });
  }

  /* Set public viewer */
  await setPublicViewer(drive, id);

  return NextResponse.json({
    id,
    title,
    content,
    type: "word",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });
}