import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

/* Batas ukuran file */
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

async function extractPdf(buffer: Buffer): Promise<string> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: true });
  return text;
}

async function extractDocx(buffer: Buffer): Promise<string> {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

async function extractXlsx(buffer: Buffer): Promise<string> {
  const XLSX = await import("xlsx");
  const workbook = XLSX.read(buffer, { type: "buffer" });

  const parts: string[] = [];
  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<any[]>(sheet, {
      header: 1,
      defval: "",
    });

    parts.push(`### Sheet: ${sheetName}`);
    for (const row of rows) {
      const line = row.map((c) => String(c ?? "")).join(" | ");
      if (line.trim()) parts.push(line);
    }
    parts.push("");
  }
  return parts.join("\n");
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No file" }, { status: 400 });
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: "File terlalu besar (max 10MB)" },
        { status: 413 }
      );
    }

    const mime = file.type || "";
    const name = file.name.toLowerCase();
    const buffer = Buffer.from(await file.arrayBuffer());

    let text = "";
    let kind: "text" | "pdf" = "text";

    /* ═══ PDF ═══ */
    if (mime === "application/pdf" || name.endsWith(".pdf")) {
      text = await extractPdf(buffer);
      kind = "text";
    }
    /* ═══ DOCX ═══ */
    else if (
      mime ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      name.endsWith(".docx")
    ) {
      text = await extractDocx(buffer);
    }
    /* ═══ XLSX / XLS ═══ */
    else if (
      mime ===
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
      mime === "application/vnd.ms-excel" ||
      name.endsWith(".xlsx") ||
      name.endsWith(".xls") ||
      name.endsWith(".csv")
    ) {
      text = await extractXlsx(buffer);
    }
    /* ═══ Plain text / Markdown / JSON ═══ */
    else if (
      mime.startsWith("text/") ||
      name.endsWith(".txt") ||
      name.endsWith(".md") ||
      name.endsWith(".json") ||
      name.endsWith(".log")
    ) {
      text = buffer.toString("utf-8");
    }
    /* ═══ DOC legacy (binary) ═══ */
    else if (name.endsWith(".doc")) {
      /* mammoth tidak support .doc, extract raw */
      text =
        "[File .doc legacy — hanya sebagian teks yang bisa dibaca]\n" +
        buffer
          .toString("utf-8")
          .replace(/[^\x20-\x7E\n\r\t]/g, " ")
          .replace(/\s+/g, " ")
          .slice(0, 20000);
    }
    /* ═══ Fallback: coba sebagai text ═══ */
    else {
      text = buffer.toString("utf-8");
    }

    /* Trim — batasi 30K karakter untuk hemat token */
    const MAX_CHARS = 30_000;
    let truncated = false;
    if (text.length > MAX_CHARS) {
      text = text.slice(0, MAX_CHARS);
      truncated = true;
    }

    return NextResponse.json({
      kind,
      name: file.name,
      size: file.size,
      mimeType: mime,
      text: text.trim(),
      truncated,
    });
  } catch (err: any) {
    console.error("[extract-file] error:", err);
    return NextResponse.json(
      { error: err?.message || "Extraction failed" },
      { status: 500 }
    );
  }
}