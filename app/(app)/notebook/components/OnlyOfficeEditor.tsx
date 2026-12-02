"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Loader2, AlertCircle } from "lucide-react";

const DocumentEditor = dynamic(
  () =>
    import("@onlyoffice/document-editor-react").then(
      (mod) => mod.DocumentEditor
    ),
  { ssr: false }
);

export default function OnlyOfficeEditor({ noteId }: { noteId: string }) {
  const [config, setConfig] = useState<any>(null);
  const [onlyofficeUrl, setOnlyofficeUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/onlyoffice/config", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ noteId }),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "Failed to load config");
        }
        const data = await res.json();
        if (cancelled) return;
        setConfig(data.config);
        setOnlyofficeUrl(data.onlyofficeUrl);
      } catch (err: any) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [noteId]);

  if (loading) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#e8eaed]">
        <Loader2 size={28} className="animate-spin text-gray-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#e8eaed] p-8">
        <div className="max-w-md text-center">
          <AlertCircle size={48} className="mx-auto mb-4 text-red-400" />
          <h3 className="mb-2 text-base font-bold">Gagal memuat editor</h3>
          <p className="text-sm text-gray-500">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full bg-[#e8eaed]">
      <DocumentEditor
        id="onlyoffice-editor"
        documentServerUrl={onlyofficeUrl}
        config={config}
        events_onDocumentReady={() => console.log("[onlyoffice] ready")}
        events_onError={(e: any) => console.error("[onlyoffice] error:", e)}
      />
    </div>
  );
}
