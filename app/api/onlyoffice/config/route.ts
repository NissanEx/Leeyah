import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";

export async function POST(req: NextRequest) {
  try {
    const { noteId } = await req.json();

    const fileUrl = `${process.env.NEXT_PUBLIC_APP_URL}/docs/sample.docx`;
    const callbackUrl = `${process.env.NEXT_PUBLIC_APP_URL}/api/onlyoffice/callback?noteId=${noteId}`;

    const config = {
      documentType: "word",
      document: {
        fileType: "docx",
        key: `${noteId}-${Date.now()}`,
        title: "sample.docx",
        url: fileUrl,
        permissions: { edit: true, download: true, print: true },
      },
      editorConfig: {
        callbackUrl,
        lang: "id",
        mode: "edit",
        user: { id: "test-user", name: "Test User" },
        customization: {
          autosave: true,
          forcesave: true,
          uiTheme: "theme-light",
        },
      },
    };

    const token = jwt.sign(config, process.env.ONLYOFFICE_JWT_SECRET!, {
      expiresIn: "1h",
    });

    return NextResponse.json({
      config: { ...config, token },
      onlyofficeUrl: process.env.ONLYOFFICE_URL,
    });
  } catch (err: any) {
    console.error("[onlyoffice/config] error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
