"use client";

import { X } from "lucide-react";
import type { Connection } from "@/lib/connectivity";

type Props = {
  node: Connection;
  isMe?: boolean;
  isSource?: boolean;
  isTarget?: boolean;
  isDragging?: boolean;
  isSelected?: boolean;
  width: number;
  height: number;
  cursor?: string;
  style?: React.CSSProperties;
  onPointerDown?: (e: React.PointerEvent) => void;
  onPointerMove?: (e: React.PointerEvent) => void;
  onPointerUp?: (e: React.PointerEvent) => void;
  onPointerCancel?: (e: React.PointerEvent) => void;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onDisconnect?: () => void;
  onRemove?: () => void;
};

export default function UserNodeCard({
  node,
  isMe = false,
  width,
  height,
  cursor = "grab",
  style,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onClick,
  onDisconnect,
  onRemove,
  isDragging = false,
}: Props) {
  const initials =
    node.initials ||
    (node.name || "?")
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  const showX = !isMe && (onDisconnect || onRemove);
  const isOrphanMode = !onDisconnect && !!onRemove;

  return (
    <div
      className="absolute select-none"
      style={{ ...style, width, height, cursor }}
    >
      <button
        type="button"
        data-no-pan
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onClick={onClick}
        className={`group flex h-full w-full items-center gap-3 rounded-xl px-1 text-left transition-all ${
          isDragging ? "scale-[1.05]" : ""
        }`}
        style={{ touchAction: "none" }}
      >
        {/* AVATAR DENGAN BINGKAI (RING) */}
        <div className="relative shrink-0">
          {node.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={node.avatarUrl}
              alt={node.name}
              // 👇 Tambahan ring-2 dan ring-offset untuk bingkai avatar
              className="h-10 w-10 rounded-full object-cover shadow-lg ring-2 ring-white/80 ring-offset-2 ring-offset-[#1C1F26]/50"
              draggable={false}
            />
          ) : (
            <div
              // 👇 Tambahan ring-2 dan ring-offset untuk fallback avatar
              className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-gray-700 to-gray-900 text-[11px] font-bold text-white shadow-lg ring-2 ring-white/80 ring-offset-2 ring-offset-[#1C1F26]/50"
            >
              {initials}
            </div>
          )}
        </div>

        {/* TEXT */}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-bold leading-tight text-white drop-shadow-md">
            {node.name || "Tanpa nama"}
            {isMe && (
              <span className="ml-1 text-[9px] font-normal text-gray-300 drop-shadow-sm">
                (kamu)
              </span>
            )}
          </p>
          <p className="truncate text-[9px] leading-tight text-gray-300 drop-shadow-sm">
            @{node.username || node.id?.slice(0, 8) || "user"}
          </p>
        </div>
      </button>

      {/* TOMBOL X */}
      {showX && (
        <button
          type="button"
          data-no-pan
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
          }}
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            if (onDisconnect) onDisconnect();
            else if (onRemove) onRemove();
          }}
          aria-label={
            isOrphanMode ? "Sembunyikan dari graph" : "Putuskan koneksi"
          }
          title={isOrphanMode ? "Sembunyikan dari graph" : "Putuskan koneksi"}
          className={`absolute -right-2 -top-2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-white text-gray-500 shadow-md transition-colors ${
            isOrphanMode
              ? "hover:bg-gray-200 hover:text-black"
              : "hover:bg-red-500 hover:text-white"
          }`}
        >
          <X size={10} strokeWidth={3} />
        </button>
      )}
    </div>
  );
}