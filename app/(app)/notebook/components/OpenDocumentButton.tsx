"use client";

import { useState } from "react";
import { FileEdit, Loader2, ExternalLink } from "lucide-react";

type Props = {
  noteId: string;
  className?: string;
};

export default function OpenDocumentButton({ noteId, className }: Props) {
  const [loading, setLoading] = useState(false);

  const handleOpen = async () => {
    setLoading(true);
    try {
      // 1. Cek environment: Electron atau web?
      const api = (window as any).electronAPI;

      if (api?.isElectron) {
        // ⚡ ELECTRON — buka dengan WPS/Word/LibreOffice yang terinstall
        const signedUrlRes = await fetch("/api/docs/signed-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ noteId }),
        });
        const { signedUrl } = await signedUrlRes.json();

        const result = await api.openDocumentExternal({
          url: signedUrl,
          filename: `${noteId}.docx`,
        });

        if (!result.success) {
          alert(
            "Tidak ada aplikasi office terinstall.\n" +
              "Silakan install Microsoft Word, WPS Office, atau LibreOffice."
          );
        }
      } else {
        // ⚡ WEB — buka di Google Docs (Opsi A)
        const res = await fetch("/api/docs/open-in-google", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ noteId }),
        });

        const data = await res.json();

        if (!res.ok) {
          if (data.error === "Google not connected") {
            // Redirect ke halaman connect
            window.location.href = "/settings/integrations?connect=google";
            return;
          }
          throw new Error(data.error || "Gagal membuka dokumen");
        }

        window.open(data.editUrl, "_blank");
      }
    } catch (err: any) {
      alert(err.message || "Gagal membuka dokumen");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleOpen}
      disabled={loading}
      className={
        className ||
        "flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      }
    >
      {loading ? (
        <>
          <Loader2 size={14} className="animate-spin" />
          Membuka...
        </>
      ) : (
        <>
          <FileEdit size={14} />
          Edit Dokumen
          <ExternalLink size={12} className="opacity-60" />
        </>
      )}
    </button>
  );
}