import { NextResponse } from "next/server";
// @ts-ignore
import HTMLtoDOCX from "html-to-docx";

// Wajib menggunakan Node.js runtime karena html-to-docx butuh Buffer
export const runtime = "nodejs";
// Wajib agar Next.js tidak meng-cache hasil export
export const dynamic = "force-dynamic"; 

export async function POST(req: Request) {
  try {
    const { html, title } = await req.json();

    if (!html) {
      return NextResponse.json(
        { error: "Konten HTML tidak boleh kosong" },
        { status: 400 }
      );
    }

    // Konversi HTML ke DOCX
    const docxBuffer = await HTMLtoDOCX(html, null, {
      table: { row: { cantSplit: true } },
      footer: true,
      pageNumber: true,
      font: "Arial",
    });

    const safeTitle = (title || "dokumen").replace(/[^\w\-]+/g, "_");

    // Kembalikan file sebagai response download
    return new NextResponse(docxBuffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${safeTitle}.docx"`,
      },
    });
  } catch (error: any) {
    console.error("[API Export DOCX Error]:", error);
    return NextResponse.json(
      { error: error.message || "Gagal membuat file DOCX" },
      { status: 500 }
    );
  }
}