"use client";

import { useState } from "react";
import { Loader2, Link2, Trash2, X } from "lucide-react";
import type { Connection, ConnectionEdge } from "@/lib/connectivity";

type Props = {
  nodes: Connection[];
  edges: ConnectionEdge[];
  currentUserId: string | null;
  open: boolean;
  onClose: () => void;
  onDelete: (edgeId: string) => Promise<void>;
};

export default function ActiveConnectionsPanel({
  nodes,
  edges,
  currentUserId,
  open,
  onClose,
  onDelete,
}: Props) {
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  if (!open) return null;

  const getNode = (id: string) => nodes.find((n) => n.id === id);

  /* Filter koneksi accepted yang melibatkan currentUser */
  const acceptedEdges = edges.filter(
    (e) => e.status === "accepted" && (e.requesterId === currentUserId || e.addresseeId === currentUserId)
  );

  const handleDelete = async (edgeId: string) => {
    setProcessingId(edgeId);
    try {
      await onDelete(edgeId);
      setConfirmId(null);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <>
      {/* Backdrop mobile */}
      <div
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm md:hidden"
        onClick={onClose}
      />

      <aside className="fixed right-0 top-0 z-50 flex h-full w-full max-w-sm flex-col border-l border-gray-200 bg-white shadow-2xl md:absolute md:top-0 md:w-[400px]">
        {/* Header */}
        <div className="flex h-14 shrink-0 items-center gap-2 border-b border-gray-100 bg-white px-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-black text-white">
            <Link2 size={15} />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-gray-900">
              Koneksi Aktif
            </p>
            <p className="text-[10px] text-gray-500">
              {acceptedEdges.length} kolaborasi
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-900"
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto [scrollbar-width:thin]">
          {acceptedEdges.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <Link2 size={40} className="mb-3 text-gray-300" strokeWidth={1.5} />
              <p className="text-sm font-medium text-gray-700">
                Belum ada koneksi aktif
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Kirim permintaan kolaborasi dari graf untuk memulai.
              </p>
            </div>
          ) : (
            acceptedEdges.map((edge) => {
              /* Tentukan siapa lawan bicara */
              const otherId =
                edge.requesterId === currentUserId
                  ? edge.addresseeId
                  : edge.requesterId;
              const other = getNode(otherId);
              const isProcessing = processingId === edge.id;
              const isConfirming = confirmId === edge.id;

              if (!other) return null;

              return (
                <div
                  key={edge.id}
                  className="flex items-center gap-3 border-b border-gray-50 px-4 py-3"
                >
                  {/* Avatar */}
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gray-900 to-gray-600 text-xs font-bold text-white">
                    {other.initials}
                  </div>

                  {/* Info */}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-gray-900">
                      {other.name}
                    </p>
                    <p className="truncate text-[11px] text-gray-500">
                      @{other.username}
                    </p>
                  </div>

                  {/* Actions */}
                  {isConfirming ? (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setConfirmId(null)}
                        disabled={isProcessing}
                        className="rounded-md border border-gray-200 px-2.5 py-1 text-[11px] font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(edge.id)}
                        disabled={isProcessing}
                        className="flex items-center gap-1 rounded-md bg-red-500 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-red-600 disabled:opacity-50"
                      >
                        {isProcessing ? (
                          <Loader2 size={11} className="animate-spin" />
                        ) : (
                          <Trash2 size={11} />
                        )}
                        Putus
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmId(edge.id)}
                      className="shrink-0 rounded-md border border-gray-200 px-2.5 py-1 text-[11px] font-medium text-gray-600 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                      title="Putuskan koneksi"
                    >
                      Putuskan
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer hint */}
        {acceptedEdges.length > 0 && (
          <div className="shrink-0 border-t border-gray-100 bg-gray-50 px-4 py-2.5">
            <p className="text-[10px] text-gray-500">
              Klik <strong>Putuskan</strong> untuk mengakhiri kolaborasi dengan peneliti.
            </p>
          </div>
        )}
      </aside>
    </>
  );
}