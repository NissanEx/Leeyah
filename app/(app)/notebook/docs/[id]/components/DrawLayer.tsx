"use client";

import { useEffect, useRef, useState } from "react";

type Point = { x: number; y: number };
type StrokeMode = "draw" | "erase";

type Stroke = {
  points: Point[];
  color: string;
  size: number;
  mode: StrokeMode;
};

type Props = {
  noteId: string;
  active: boolean;
  color: string;
  size: number;
  eraser: boolean;   // ← BARU
  clearKey?: number;
  undoKey?: number;
};

export default function DrawLayer({
  noteId,
  active,
  color,
  size,
  eraser,
  clearKey,
  undoKey,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const drawing = useRef(false);
  const current = useRef<Stroke | null>(null);

  /* Load dari localStorage */
  useEffect(() => {
    if (!noteId) return;
    try {
      const raw = localStorage.getItem(`docs:drawing:${noteId}`);
      setStrokes(raw ? JSON.parse(raw) : []);
    } catch {
      setStrokes([]);
    }
  }, [noteId]);

  /* Simpan ke localStorage */
  useEffect(() => {
    if (!noteId) return;
    try {
      localStorage.setItem(`docs:drawing:${noteId}`, JSON.stringify(strokes));
    } catch {}
  }, [noteId, strokes]);

  /* Clear dari luar */
  useEffect(() => {
    if (clearKey === undefined || clearKey === 0) return;
    setStrokes([]);
  }, [clearKey]);

  /* Undo dari luar */
  useEffect(() => {
    if (undoKey === undefined || undoKey === 0) return;
    setStrokes((prev) => prev.slice(0, -1));
  }, [undoKey]);

  /* Undo Ctrl+Z */
  useEffect(() => {
    if (!active) return;
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "z") {
        e.preventDefault();
        setStrokes((prev) => prev.slice(0, -1));
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [active]);

  const redraw = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    /* Reset composite */
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, c.width, c.height);

    const all = current.current ? [...strokes, current.current] : strokes;

    for (const s of all) {
      if (s.points.length < 1) continue;

      /* Eraser → destination-out, hapus pixel yang sudah tergambar */
      if (s.mode === "erase") {
        ctx.globalCompositeOperation = "destination-out";
      } else {
        ctx.globalCompositeOperation = "source-over";
      }

      ctx.beginPath();
      ctx.lineWidth = s.size;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = s.mode === "erase" ? "rgba(0,0,0,1)" : s.color;

      if (s.points.length === 1) {
        const p = s.points[0];
        ctx.arc(p.x, p.y, s.size / 2, 0, Math.PI * 2);
        ctx.fillStyle = s.mode === "erase" ? "rgba(0,0,0,1)" : s.color;
        ctx.fill();
        continue;
      }

      ctx.moveTo(s.points[0].x, s.points[0].y);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x, s.points[i].y);
      }
      ctx.stroke();
    }

    ctx.globalCompositeOperation = "source-over";
  };

  /* Resize canvas */
  useEffect(() => {
    const c = canvasRef.current;
    const box = containerRef.current;
    if (!c || !box) return;

    const resize = () => {
      const rect = box.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const newW = Math.round(rect.width * dpr);
      const newH = Math.round(rect.height * dpr);

      if (c.width === newW && c.height === newH) return;

      c.width = newW;
      c.height = newH;
      c.style.width = `${rect.width}px`;
      c.style.height = `${rect.height}px`;
      redraw();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(box);
    resize();

    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strokes, color, size, eraser]);

  const getPoint = (e: React.PointerEvent): Point => {
    const c = canvasRef.current!;
    const rect = c.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const onDown = (e: React.PointerEvent) => {
    if (!active) return;
    e.preventDefault();
    (e.target as Element).setPointerCapture(e.pointerId);
    drawing.current = true;
    current.current = {
      points: [getPoint(e)],
      color,
      /* Eraser sedikit lebih besar dari kuas */
      size: eraser ? Math.max(12, size * 3) : size,
      mode: eraser ? "erase" : "draw",
    };
    redraw();
  };

  const onMove = (e: React.PointerEvent) => {
    if (!drawing.current || !current.current) return;
    current.current.points.push(getPoint(e));
    redraw();
  };

  const onUp = () => {
    if (!drawing.current || !current.current) return;
    drawing.current = false;
    const finished = current.current;
    current.current = null;
    setStrokes((prev) => [...prev, finished]);
  };

  return (
    <div
      ref={containerRef}
      className="draw-layer"
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: active ? "auto" : "none",
        zIndex: 20,
        cursor: active ? (eraser ? "cell" : "crosshair") : "default",
        touchAction: "none",
      }}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: active ? "auto" : "none",
        }}
      />
    </div>
  );
}