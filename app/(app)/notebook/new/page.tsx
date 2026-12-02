"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { getFolders, createNote } from "@/lib/notebook";

export default function NewNotePage() {
  const router = useRouter();

  useEffect(() => {
    async function run() {
      try {
        const folders = await getFolders();

        // Belum ada folder → trigger folder picker di /notebook
        if (folders.length === 0) {
          sessionStorage.setItem("trigger_new_folder", "1");
          router.replace("/notebook");
          return;
        }

        // Ada folder → buat catatan di folder pertama
        const note = await createNote(folders[0].id, "Tanpa judul", "");
        if (!note) throw new Error("Catatan gagal dibuat");
        router.replace(`/notebook/${note.id}`);
      } catch (e: any) {
        alert("Gagal membuat catatan: " + e.message);
        router.replace("/notebook");
      }
    }

    run();
  }, [router]);

  return (
    <div className="flex h-full items-center justify-center">
      <div className="flex flex-col items-center">
        <Loader2 size={32} className="animate-spin text-[#1e88e5]" />
        <p className="mt-3 text-xs text-gray-400">Menyiapkan catatan...</p>
      </div>
    </div>
  );
}