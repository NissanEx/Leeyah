"use client";

import { useRef, useState } from "react";
import Image, { type ImageOptions } from "@tiptap/extension-image";
import {
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";

type Align = "left" | "center" | "right";

const MIN_W = 60;
/* 816 - (80 × 2) = 656 */
export const CONTENT_W = 656;

/* ─── Helper: guard width supaya tidak pernah NaN ─── */
function parseWidth(raw: unknown): number | null {
  if (raw == null) return null;
  const s = String(raw).replace("px", "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/* ─── WRAP style per align ─── */
const WRAP_STYLE: Record<Align, React.CSSProperties> = {
  left: {
    float: "left",
    display: "inline-block",
    margin: "4px 16px 8px 0",
    maxWidth: "55%",
    lineHeight: 0,
  },
  center: {
    display: "block",
    margin: "8px auto",
    width: "fit-content",
    lineHeight: 0,
  },
  right: {
    float: "right",
    display: "inline-block",
    margin: "4px 0 8px 16px",
    maxWidth: "55%",
    lineHeight: 0,
  },
};

/* ============================================================
   NODE VIEW
   ============================================================ */
function ImageView({
  node,
  updateAttributes,
  selected,
  editor,
}: NodeViewProps) {
  const boxRef = useRef<HTMLSpanElement>(null);
  const [liveW, setLiveW] = useState<number | null>(null);

  const { src, alt, title } = node.attrs;
  const align = (node.attrs.align || "left") as Align;
  const savedWidth = parseWidth(node.attrs.width);
  const showHandles = selected && editor.isEditable;

  /* ─── Resize handler ─── */
  const startResize = (e: React.PointerEvent, side: "left" | "right") => {
    e.preventDefault();
    e.stopPropagation();
    const box = boxRef.current;
    if (!box) return;

    const startX = e.clientX;
    const startW = box.getBoundingClientRect().width;
    if (!Number.isFinite(startW) || startW <= 0) return;

    const sign = side === "right" ? 1 : -1;
    const factor = align === "center" ? 2 : 1;
    let current = startW;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) * sign * factor;
      current = Math.min(CONTENT_W, Math.max(MIN_W, startW + dx));
      setLiveW(current);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (Number.isFinite(current) && current > 0) {
        updateAttributes({ width: Math.round(current) });
      }
      setLiveW(null);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const sides: ("left" | "right")[] =
    align === "left"
      ? ["right"]
      : align === "right"
      ? ["left"]
      : ["left", "right"];

  const handle =
    "absolute h-2.5 w-2.5 rounded-[3px] border border-blue-500 bg-white";

  const boxStyle: React.CSSProperties = {
    position: "relative",
    display: "inline-block",
    width: liveW ?? savedWidth ?? undefined,
    maxWidth: "100%",
    outline: showHandles ? "2px solid #3b82f6" : "none",
    lineHeight: 0,
  };

  const imgStyle: React.CSSProperties = {
    display: "block",
    width: liveW != null || savedWidth != null ? "100%" : undefined,
    maxWidth: "100%",
    height: "auto",
    margin: 0,
  };

  return (
    <NodeViewWrapper
      as="span"
      className="resizable-image"
      style={WRAP_STYLE[align]}
      data-align={align}
      data-drag-handle
    >
      <span ref={boxRef} contentEditable={false} style={boxStyle}>
        {/* TANPA onLoad dispatch transaction.
            TANPA draggable={false} di img — biar ProseMirror yang handle drag. */}
        <img
          src={src}
          alt={alt || ""}
          title={title || undefined}
          style={imgStyle}
        />

        {showHandles &&
          sides.map((side) => (
            <span key={side}>
              <span
                onPointerDown={(e) => startResize(e, side)}
                className={`${handle} -top-1.5 ${
                  side === "right"
                    ? "-right-1.5 cursor-nesw-resize"
                    : "-left-1.5 cursor-nwse-resize"
                }`}
              />
              <span
                onPointerDown={(e) => startResize(e, side)}
                className={`${handle} -bottom-1.5 ${
                  side === "right"
                    ? "-right-1.5 cursor-nwse-resize"
                    : "-left-1.5 cursor-nwse-resize"
                }`}
              />
            </span>
          ))}
      </span>
    </NodeViewWrapper>
  );
}

/* ============================================================
   EXTENSION
   ============================================================ */
export const ResizableImage = Image.extend({
  /* WAJIB true — supaya ProseMirror handle drag.
     Kalau false, browser native yang handle → copy HTML → duplikat. */
  draggable: true,

  addOptions(): ImageOptions {
    return {
      ...this.parent?.(),
      allowBase64: true,
      /* inline: true supaya cocok dengan NodeViewWrapper as="span" */
      inline: true,
    } as ImageOptions;
  },

  addAttributes() {
    return {
      ...this.parent?.(),

      width: {
        default: null,
        parseHTML: (el: HTMLElement) => {
          const raw =
            el.getAttribute("width") ||
            el.style.width?.replace("px", "") ||
            null;
          if (!raw) return null;
          const n = Number(raw);
          return Number.isFinite(n) && n > 0 ? n : null;
        },
        renderHTML: (attrs: Record<string, any>) => {
          const n = Number(attrs.width);
          if (!Number.isFinite(n) || n <= 0) return {};
          return {
            width: n,
            style: `width:${n}px;height:auto;`,
          };
        },
      },

      align: {
        default: "left",
        parseHTML: (el: HTMLElement) =>
          el.getAttribute("data-align") || "left",
        renderHTML: (attrs: Record<string, any>) => {
          const style =
            attrs.align === "center"
              ? "display:block;margin:8px auto;"
              : attrs.align === "right"
              ? "float:right;display:inline-block;margin:4px 0 8px 16px;max-width:55%;"
              : "float:left;display:inline-block;margin:4px 16px 8px 0;max-width:55%;";
          return { "data-align": attrs.align, style };
        },
      },
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(ImageView);
  },
});