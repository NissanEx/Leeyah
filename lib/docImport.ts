// lib/docImport.ts

/* ============================================================
   EXTRACT PDF → HTML
   ============================================================ */
/* ============================================================
   EXTRACT PDF → HTML (TEXT ONLY, no image)
   ============================================================ */
export async function extractPdfToHtml(file: File): Promise<string> {
  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  const pagesHtml: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();

    let lastY: number | null = null;
    let line = "";
    const lines: string[] = [];

    for (const item of textContent.items as any[]) {
      const y = item.transform?.[5];
      if (lastY !== null && Math.abs(y - lastY) > 2) {
        lines.push(line.trim());
        line = "";
      }
      line += item.str + " ";
      lastY = y;
    }
    if (line.trim()) lines.push(line.trim());

    const pageText = lines.filter((l) => l).join("\n");
    const textHtml = pageText
      ? pageText
          .split(/\n{1,}/)
          .filter((p) => p.trim())
          .map((p) => `<p>${p.replace(/</g, "&lt;")}</p>`)
          .join("")
      : "";

    if (textHtml) pagesHtml.push(textHtml);
  }

  return pagesHtml.join("<hr />");
}

/* ============================================================
   EXTRACT DOCX → HTML
   ============================================================ */
export async function extractDocxToHtml(file: File): Promise<string> {
  const mammoth = (await import("mammoth")).default;
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.convertToHtml({ arrayBuffer });
  return result.value || "<p>(Dokumen kosong)</p>";
}

/* ============================================================
   DETEKSI TIPE FILE
   ============================================================ */
export function isDocx(file: File): boolean {
  const name = file.name.toLowerCase();
  return (
    name.endsWith(".docx") ||
    file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  );
}

export function isPdf(file: File): boolean {
  const name = file.name.toLowerCase();
  return name.endsWith(".pdf") || file.type === "application/pdf";
}

export function isSupported(file: File): boolean {
  return isDocx(file) || isPdf(file);
}