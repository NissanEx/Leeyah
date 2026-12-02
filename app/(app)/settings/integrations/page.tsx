"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";

export default function IntegrationsPage() {
  const searchParams = useSearchParams();
  const connected = searchParams.get("connected");
  const error = searchParams.get("error");
  const connect = searchParams.get("connect");

  const [checking, setChecking] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  // Auto trigger connect
  useEffect(() => {
    if (connect === "google") {
      window.location.href = "/api/google/connect";
    }
  }, [connect]);

  // ⚡ FIX: kalau baru connect sukses, langsung set true tanpa nunggu fetch
  useEffect(() => {
    if (connected === "google") {
      setIsConnected(true);
      setChecking(false);
      return;
    }

    // Fallback: fetch status
    fetch("/api/google/status")
      .then((res) => res.json())
      .then((data) => setIsConnected(!!data.connected))
      .catch(() => setIsConnected(false))
      .finally(() => setChecking(false));
  }, [connected]);

  const handleDisconnect = async () => {
    if (!confirm("Putuskan koneksi Google Drive?")) return;
    const res = await fetch("/api/google/disconnect", { method: "POST" });
    if (res.ok) {
      setIsConnected(false);
      // Hapus query param dari URL
      window.location.href = "/settings/integrations";
    }
  };

  return (
    <div className="mx-auto max-w-2xl p-6">
      <h1 className="mb-2 text-2xl font-bold text-gray-900">Integrasi</h1>
      <p className="mb-6 text-sm text-gray-500">
        Hubungkan akun Anda untuk mengaktifkan fitur tambahan.
      </p>

      {connected === "google" && (
        <div className="mb-4 flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700">
          <CheckCircle2 size={16} />
          Google Drive berhasil terhubung!
        </div>
      )}

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          <XCircle size={16} />
          Gagal connect: <code className="font-mono">{error}</code>
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-50">
            <svg viewBox="0 0 24 24" className="h-6 w-6">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
          </div>

          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-gray-900">Google Drive</h3>
              {checking ? (
                <Loader2 size={14} className="animate-spin text-gray-400" />
              ) : isConnected ? (
                <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold text-green-700">
                  TERHUBUNG
                </span>
              ) : null}
            </div>
            <p className="mb-3 mt-1 text-sm text-gray-500">
              Buka dokumen di Google Docs — langsung dari browser tanpa install apapun.
            </p>

            {isConnected ? (
              <button
                onClick={handleDisconnect}
                className="rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                Putuskan
              </button>
            ) : (
              <a
                href="/api/google/connect"
                className="inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Hubungkan Google
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
