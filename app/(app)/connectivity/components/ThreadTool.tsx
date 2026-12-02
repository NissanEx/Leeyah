"use client";

import { useCallback, useState } from "react";
import { Loader2, X, Zap } from "lucide-react";
import {
  sendConnectionRequest,
  checkConnectionStatus,
} from "@/lib/connectivity";
export type ThreadState = {
  active: boolean;
  fromId: string | null;
};

type UseThreadToolProps = {
  currentUserId: string | null;
  onRequestSent: () => void;
};

export function useThreadTool({
  currentUserId,
  onRequestSent,
}: UseThreadToolProps) {
  const [active, setActive] = useState(false);
  const [fromId, setFromId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  /* ============================================================
     TOGGLE — saat ON, source otomatis = current user
     ============================================================ */
  const toggle = useCallback(() => {
    setActive((v) => {
      if (v) {
        /* OFF → reset */
        setFromId(null);
        return false;
      } else {
        /* ON → source otomatis = diri sendiri */
        setFromId(currentUserId);
        return true;
      }
    });
  }, [currentUserId]);

  const cancel = useCallback(() => {
    setActive(false);
    setFromId(null);
  }, []);

  /* ============================================================
     NODE CLICK — klik node lain = target, kirim request
     ============================================================ */
 const handleNodeClick = useCallback(
  async (nodeId: string) => {
    if (!active || !currentUserId) return;

    /* Klik diri sendiri → skip */
    if (nodeId === currentUserId) return;

    setSending(true);
    try {
      /* Cek dulu status */
      const status = await checkConnectionStatus(currentUserId, nodeId);

      if (status === "accepted") {
        alert("Kamu sudah terhubung dengan peneliti ini");
        return;
      }

      if (status === "pending") {
        alert("Permintaan sudah pernah dikirim, tunggu konfirmasi");
        return;
      }

      /* Kirim request */
      await sendConnectionRequest(nodeId);
      onRequestSent();
      alert("Permintaan kolaborasi terkirim!");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Gagal kirim";
      alert("Error: " + message);
    } finally {
      setSending(false);
    }
  },
  [active, currentUserId, onRequestSent]
);

  return {
    active,
    fromId,
    sending,
    toggle,
    cancel,
    handleNodeClick,
  };
}

/* ============================================================
   TOOLBAR
   ============================================================ */
type ThreadToolbarProps = {
  active: boolean;
  fromId: string | null;
  currentUserId: string | null;
  sending: boolean;
  onToggle: () => void;
  onCancel: () => void;
};

export function ThreadToolbar({
  active,
  fromId,
  currentUserId,
  sending,
  onToggle,
  onCancel,
}: ThreadToolbarProps) {
  const isSourceMe = fromId === currentUserId;

  return (
    <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 shadow-sm">
      <button
        type="button"
        onClick={onToggle}
        className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
          active
            ? "bg-black text-white"
            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
        }`}
      >
        <Zap size={13} />
        {active ? "Benang ON" : "Benang OFF"}
      </button>

      {active && isSourceMe && (
        <span className="text-[10px] text-gray-500">
          Klik peneliti tujuan untuk kirim permintaan kolaborasi
        </span>
      )}

      {active && (
        <button
          type="button"
          onClick={onCancel}
          className="flex h-6 w-6 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          aria-label="Cancel"
        >
          {sending ? (
            <Loader2 size={12} className="animate-spin" />
          ) : (
            <X size={14} />
          )}
        </button>
      )}
    </div>
  );
}