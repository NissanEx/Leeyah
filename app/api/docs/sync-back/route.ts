import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { noteId } = await req.json();

  const { data: tokenRow } = await supabase
    .from("google_tokens")
    .select("refresh_token")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!tokenRow) return NextResponse.json({ error: "Google not connected" }, { status: 400 });

  const { data: map } = await supabase
    .from("google_doc_map")
    .select("google_file_id")
    .eq("note_id", noteId)
    .single();

  if (!map) return NextResponse.json({ error: "Not synced to Drive" }, { status: 400 });

  const { data: note } = await supabase
    .from("notebook_notes")
    .select("storage_path")
    .eq("id", noteId)
    .single();

  if (!note?.storage_path) {
    return NextResponse.json({ error: "Note tidak punya storage_path" }, { status: 400 });
  }

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
  oauth2Client.setCredentials({ refresh_token: tokenRow.refresh_token });

  const drive = google.drive({ version: "v3", auth: oauth2Client });

  try {
    const exported = await drive.files.export(
      {
        fileId: map.google_file_id,
        mimeType:
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      },
      { responseType: "arraybuffer" }
    );

    const buffer = Buffer.from(exported.data as ArrayBuffer);

    const { error: uploadError } = await supabase.storage
      .from("notebook-docs")
      .upload(note.storage_path, buffer, {
        upsert: true,
        contentType:
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });

    if (uploadError) {
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    await supabase
      .from("google_doc_map")
      .update({ last_synced_at: new Date().toISOString() })
      .eq("note_id", noteId);

    await supabase
      .from("notebook_notes")
      .update({ size: buffer.byteLength })
      .eq("id", noteId);

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("[sync-back] error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
