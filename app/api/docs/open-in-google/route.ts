import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import { Readable } from "stream";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { noteId } = await req.json();

  // Cek apakah Google sudah terhubung
  const { data: tokenRow } = await supabase
    .from("google_tokens")
    .select("refresh_token")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!tokenRow) {
    return NextResponse.json({ error: "Google not connected" }, { status: 400 });
  }

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
  oauth2Client.setCredentials({ refresh_token: tokenRow.refresh_token });

  // Cek mapping yang sudah ada
  const { data: existing } = await supabase
    .from("google_doc_map")
    .select("google_file_id")
    .eq("note_id", noteId)
    .maybeSingle();

  const drive = google.drive({ version: "v3", auth: oauth2Client });
  let fileId = existing?.google_file_id;

  if (!fileId) {
    const { data: note } = await supabase
      .from("notebook_notes")
      .select("storage_path, title")
      .eq("id", noteId)
      .single();

    if (!note) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 });
    }

    if (!note.storage_path) {
      return NextResponse.json(
        { error: "Note belum punya file .docx di storage" },
        { status: 400 }
      );
    }

    const { data: fileBlob, error: downloadError } = await supabase.storage
      .from("notebook-docs")
      .download(note.storage_path);

    if (downloadError || !fileBlob) {
      console.error("[open-in-google] download error:", downloadError);
      return NextResponse.json({ error: "File tidak bisa diakses" }, { status: 404 });
    }

    const buffer = Buffer.from(await fileBlob.arrayBuffer());
    const stream = Readable.from(buffer);

    const driveRes = await drive.files.create({
      requestBody: {
        name: note.title || "Dokumen",
        mimeType: "application/vnd.google-apps.document",
      },
      media: {
        mimeType:
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        body: stream,
      },
      fields: "id, webViewLink",
    });

    fileId = driveRes.data.id!;

    await supabase.from("google_doc_map").insert({
      note_id: noteId,
      user_id: user.id,
      google_file_id: fileId,
    });
  }

  return NextResponse.json({
    editUrl: `https://docs.google.com/document/d/${fileId}/edit`,
    fileId,
  });
}
