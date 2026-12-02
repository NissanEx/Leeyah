import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { noteId } = await req.json();

  const { data: note } = await supabase
    .from("notebook_notes")
    .select("storage_path, user_id")
    .eq("id", noteId)
    .single();

  if (!note || note.user_id !== user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!note.storage_path) {
    return NextResponse.json({ error: "File belum diupload" }, { status: 400 });
  }

  const { data: signed, error } = await supabase.storage
    .from("notebook-docs")
    .createSignedUrl(note.storage_path, 3600);

  if (error || !signed) {
    return NextResponse.json({ error: "Gagal buat signed URL" }, { status: 500 });
  }

  return NextResponse.json({ signedUrl: signed.signedUrl });
}
