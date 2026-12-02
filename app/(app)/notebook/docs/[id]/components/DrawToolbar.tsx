"use client";

import { Undo2, Eraser, Trash2, X, Pencil, Check } from "lucide-react";

type Props = {
  color: string;
  size: number;
  eraser: boolean;
  onColorChange: (c: string) => void;
  onSizeChange: (s: number) => void;
  onEraserChange: (v: boolean) => void;
  onUndo: () => void;
  onClear: () => void;
  onExit: () => void;
};

const COLORS = [
  "#ef4444",
  "#f59e0b",
  "#10b981",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#111827",
];

const SIZES = [
  { label: "S", value: 2 },
  { label: "M", value: 4 },
  { label: "L", value: 8 },
  { label: "XL", value: 14 },
];

export default function DrawToolbar({
  color,
  size,
  eraser,
  onColorChange,
  onSizeChange,
  onEraserChange,
  onUndo,
  onClear,
  onExit,
}: Props) {
  return (
    <div className="draw-toolbar">
      <div className="draw-toolbar__label">
        <Pencil size={14} />
        <span>Mode Gambar</span>
      </div>

      <div className="draw-toolbar__divider" />

      <div className="draw-toolbar__group">
        {COLORS.map((c) => (
          <button
            key={c}
            onClick={() => {
              onColorChange(c);
              onEraserChange(false);
            }}
            className="draw-toolbar__swatch"
            style={{
              background: c,
              border: "1px solid transparent",
            }}
            title={c}
          >
            {color === c && !eraser && (
              <Check size={12} style={{ color: "#fff" }} />
            )}
          </button>
        ))}
      </div>

      <div className="draw-toolbar__divider" />

      <div className="draw-toolbar__group">
        {SIZES.map((s) => (
          <button
            key={s.value}
            onClick={() => onSizeChange(s.value)}
            className={`draw-toolbar__size ${
              size === s.value ? "draw-toolbar__size--active" : ""
            }`}
            title={`Ukuran ${s.value}px`}
          >
            <span
              className="draw-toolbar__dot"
              style={{
                width: Math.max(4, s.value + 2),
                height: Math.max(4, s.value + 2),
                background: eraser ? "#9ca3af" : color,
              }}
            />
          </button>
        ))}
      </div>

      <div className="draw-toolbar__divider" />

      <button
        onClick={onUndo}
        className="draw-toolbar__btn"
        title="Undo (Ctrl+Z)"
      >
        <Undo2 size={16} />
      </button>

      <button
        onClick={onClear}
        className="draw-toolbar__btn"
        title="Hapus semua goresan"
      >
        <Trash2 size={16} />
      </button>

      <button
        onClick={() => onEraserChange(!eraser)}
        className={`draw-toolbar__btn ${
          eraser ? "draw-toolbar__btn--active" : ""
        }`}
        title="Penghapus asli (hapus pixel)"
      >
        <Eraser size={16} />
      </button>

      <div className="draw-toolbar__divider" />

      <button
        onClick={onExit}
        className="draw-toolbar__btn draw-toolbar__btn--danger"
        title="Keluar mode gambar (Esc)"
      >
        <X size={16} />
      </button>
    </div>
  );
}