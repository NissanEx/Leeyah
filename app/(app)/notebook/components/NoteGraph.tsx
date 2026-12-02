"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import {
  FileText,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Zap,
  X,
  Link2,
  Unlink,
} from "lucide-react";
import type { Note } from "@/lib/notebook";

type PlacedNode = {
  id: string;
  x: number;
  y: number;
};

type Props = {
  allNotes: Note[];
  placedNodes: Note[];
  placed: PlacedNode[];
  selectedNote: Note | null;
  linkedMap: Record<string, string[]>;
  onToggleLink: (fromId: string, toId: string) => void;
  onSelectNote: (note: Note) => void;
  onOpenNote: (note: Note) => void;
  onRemoveFromGraph: (noteId: string) => void;
  onDropNote: (note: Note, x: number, y: number) => void;
  onNodeMove: (noteId: string, x: number, y: number) => void;
};

const NODE_W = 180;
const NODE_H = 56;

const THREAD_CURSOR = `url("data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <circle cx="16" cy="16" r="10" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.4"/>
  <circle cx="16" cy="16" r="4" fill="#ffffff"/>
</svg>
`)}") 16 16, crosshair`;

export default function NoteGraph({
  allNotes,
  placedNodes,
  placed,
  selectedNote,
  linkedMap,
  onToggleLink,
  onSelectNote,
  onOpenNote,
  onRemoveFromGraph,
  onDropNote,
  onNodeMove,
}: Props) {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [panning, setPanning] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [hoveredEdge, setHoveredEdge] = useState<string | null>(null);
  const [dragPosition, setDragPosition] = useState<{ x: number; y: number } | null>(null);

  const [threadActive, setThreadActive] = useState(false);
  const [threadFromId, setThreadFromId] = useState<string | null>(null);
  const [threadCursor, setThreadCursor] = useState<{ x: number; y: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [contextMenu, setContextMenu] = useState<{
    noteId: string;
    x: number;
    y: number;
  } | null>(null);

  const panRef = useRef({ x: 0, y: 0, offsetX: 0, offsetY: 0 });
  const dragRef = useRef({ id: "", startX: 0, startY: 0, nodeX: 0, nodeY: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const movedRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  }, []);

  useEffect(() => {
    const handleClick = () => setContextMenu(null);
    if (contextMenu) {
      document.addEventListener("click", handleClick);
      return () => document.removeEventListener("click", handleClick);
    }
  }, [contextMenu]);

  const getPos = (id: string) => {
    if (draggingId === id && dragPosition) {
      return { x: dragPosition.x, y: dragPosition.y };
    }
    return placed.find((p) => p.id === id);
  };

  const handleCanvasDown = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest("[data-no-pan]")) return;
    if (threadActive) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    setPanning(true);
    panRef.current = {
      x: e.clientX,
      y: e.clientY,
      offsetX: offset.x,
      offsetY: offset.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleCanvasMove = (e: React.PointerEvent) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const canvasX = e.clientX - rect.left - offset.x;
    const canvasY = e.clientY - rect.top - offset.y;

    if (threadActive) {
      setThreadCursor({ x: canvasX / scale, y: canvasY / scale });
      return;
    }

    if (!panning) return;
    const dx = e.clientX - panRef.current.x;
    const dy = e.clientY - panRef.current.y;
    setOffset({
      x: panRef.current.offsetX + dx,
      y: panRef.current.offsetY + dy,
    });
  };

  const handleCanvasUp = (e: React.PointerEvent) => {
    setPanning(false);
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const noteId = e.dataTransfer.getData("noteId");
    if (!noteId) return;

    const note = allNotes.find((n) => n.id === noteId);
    if (!note) return;

    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const x = (e.clientX - rect.left - offset.x) / scale - NODE_W / 2;
    const y = (e.clientY - rect.top - offset.y) / scale - NODE_H / 2;

    onDropNote(note, x, y);
    showToast("Ditambahkan ke graph");
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  };

  const handleNodeDown = useCallback(
    (e: React.PointerEvent, nodeId: string) => {
      if (threadActive) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.stopPropagation();
      if (e.pointerType === "touch") e.preventDefault();

      const node = placed.find((p) => p.id === nodeId);
      if (!node) return;

      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {}

      movedRef.current = false;
      setDraggingId(nodeId);
      setDragPosition({ x: node.x, y: node.y });
      dragRef.current = {
        id: nodeId,
        startX: e.clientX,
        startY: e.clientY,
        nodeX: node.x,
        nodeY: node.y,
      };
    },
    [placed, threadActive]
  );

  const handleNodeMove = useCallback(
    (e: React.PointerEvent) => {
      if (!draggingId) return;
      if (e.pointerType === "touch") e.preventDefault();

      const dx = (e.clientX - dragRef.current.startX) / scale;
      const dy = (e.clientY - dragRef.current.startY) / scale;

      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        movedRef.current = true;
      }

      setDragPosition({
        x: dragRef.current.nodeX + dx,
        y: dragRef.current.nodeY + dy,
      });
    },
    [draggingId, scale]
  );

  const handleNodeUp = useCallback(
    (e: React.PointerEvent) => {
      const id = draggingId;
      const finalPos = dragPosition;
      setDraggingId(null);

      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}

      if (id && movedRef.current && finalPos) {
        onNodeMove(id, finalPos.x, finalPos.y);
      }

      setDragPosition(null);
      setTimeout(() => {
        movedRef.current = false;
      }, 100);
    },
    [draggingId, dragPosition, onNodeMove]
  );

  const handleNodeClick = (note: Note) => {
    if (movedRef.current) return;

    if (threadActive) {
      if (!threadFromId) {
        setThreadFromId(note.id);
        onSelectNote(note);
        showToast("Pilih catatan tujuan...");
        return;
      }

      if (threadFromId === note.id) {
        setThreadFromId(null);
        return;
      }

      const currentLinks = linkedMap[threadFromId] || [];
      const alreadyLinked = currentLinks.includes(note.id);

      onToggleLink(threadFromId, note.id);
      setThreadFromId(null);
      showToast(alreadyLinked ? "Link dihapus" : "Terhubung!");
      return;
    }

    onSelectNote(note);
  };

  const handleNodeContextMenu = (
    e: React.MouseEvent,
    noteId: string
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    setContextMenu({
      noteId,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handleDisconnectAll = async () => {
    if (!contextMenu) return;
    const noteId = contextMenu.noteId;
    const linkedIds = linkedMap[noteId] || [];

    if (linkedIds.length === 0) {
      showToast("Catatan ini belum terhubung");
      setContextMenu(null);
      return;
    }

    for (const targetId of linkedIds) {
      onToggleLink(noteId, targetId);
    }

    showToast(`${linkedIds.length} link diputuskan`);
    setContextMenu(null);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setScale((s) => Math.min(2, Math.max(0.5, s + delta)));
  };

  const fromNode = threadFromId ? getPos(threadFromId) : null;

  const placedIds = new Set(placedNodes.map((n) => n.id));
  const edges: { id: string; from: string; to: string }[] = [];
  Object.entries(linkedMap).forEach(([fromId, toIds]) => {
    if (!placedIds.has(fromId)) return;
    toIds.forEach((toId) => {
      if (!placedIds.has(toId)) return;
      const exists = edges.some(
        (e) =>
          (e.from === fromId && e.to === toId) ||
          (e.from === toId && e.to === fromId)
      );
      if (!exists) {
        const edgeId = [fromId, toId].sort().join("__");
        edges.push({ id: edgeId, from: fromId, to: toId });
      }
    });
  });

  const cursorStyle = threadActive
    ? THREAD_CURSOR
    : panning
    ? "grabbing"
    : draggingId
    ? "grabbing"
    : "grab";

  return (
    <div
      ref={containerRef}
      onPointerDown={handleCanvasDown}
      onPointerMove={handleCanvasMove}
      onPointerUp={handleCanvasUp}
      onPointerCancel={handleCanvasUp}
      onWheel={handleWheel}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      className="relative h-full w-full overflow-hidden bg-[#0a0a0a]"
      style={{
        backgroundImage:
          "radial-gradient(circle, rgba(255,255,255,0.08) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
        cursor: cursorStyle,
        touchAction: "none",
      }}
    >
      {/* ============================================================
          THREAD TOOLBAR — Dark
          ============================================================ */}
      <div
        data-no-pan
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute left-4 top-4 z-20 flex items-center gap-2"
      >
        <button
          onClick={() => {
            setThreadActive((v) => !v);
            setThreadFromId(null);
            setThreadCursor(null);
          }}
          className={`flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium shadow-sm transition-all ${
            threadActive
              ? "border-white/40 bg-white text-black"
              : "border-white/10 bg-white/[0.03] text-gray-300 hover:border-white/30 hover:bg-white/[0.06] hover:text-white"
          }`}
        >
          <Zap size={13} className={threadActive ? "fill-black" : ""} />
          {threadActive ? "Benang ON" : "Benang OFF"}
        </button>

        {threadActive && (
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-[#1a1a1a] px-3 py-2 text-[10px] shadow-sm">
            <div className="flex h-4 w-4 items-center justify-center rounded-full bg-white text-[8px] font-bold text-black">
              {threadFromId ? "2" : "1"}
            </div>
            <span className="font-medium text-gray-200">
              {threadFromId ? "Klik catatan tujuan" : "Klik catatan asal"}
            </span>
            <button
              onClick={() => {
                setThreadActive(false);
                setThreadFromId(null);
                setThreadCursor(null);
              }}
              className="flex h-5 w-5 items-center justify-center rounded-full text-gray-500 hover:bg-white/10 hover:text-white"
            >
              <X size={11} />
            </button>
          </div>
        )}
      </div>

      {/* ============================================================
          TOAST — Dark
          ============================================================ */}
      {toast && (
        <div className="absolute left-1/2 top-4 z-30 -translate-x-1/2 animate-fade-in">
          <div className="rounded-full bg-white px-4 py-2 text-[11px] font-medium text-black shadow-lg">
            {toast}
          </div>
        </div>
      )}

      {/* ============================================================
          CANVAS
          ============================================================ */}
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{
          transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
          transition: panning
            ? "none"
            : "transform 0.15s cubic-bezier(0.4, 0, 0.2, 1)",
        }}
      >
        {/* SVG — Edges */}
        <svg
          className="absolute left-0 top-0"
          width="3000"
          height="3000"
          style={{ overflow: "visible", pointerEvents: "none" }}
        >
          {edges.map((edge) => {
            const from = getPos(edge.from);
            const to = getPos(edge.to);
            if (!from || !to) return null;

            const x1 = from.x + NODE_W / 2;
            const y1 = from.y + NODE_H / 2;
            const x2 = to.x + NODE_W / 2;
            const y2 = to.y + NODE_H / 2;

            const dx = x2 - x1;
            const dy = y2 - y1;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const off1 = Math.min(dist * 0.3, 80);
            const off2 = Math.min(dist * 0.3, 80);

            const cx1 = x1 + dx * 0.4;
            const cy1 = y1 - off1;
            const cx2 = x2 - dx * 0.4;
            const cy2 = y2 + off2;

            const path = `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`;

            const isHovered = hoveredEdge === edge.id;

            const midX = (x1 + x2) / 2 + (cx1 + cx2 - x1 - x2) / 2;
            const midY = (y1 + y2) / 2 + (cy1 + cy2 - y1 - y2) / 2;

            return (
              <g key={edge.id}>
                {/* Shadow halo */}
                <path
                  d={path}
                  stroke="#ffffff"
                  strokeWidth={isHovered ? 14 : 8}
                  fill="none"
                  opacity={isHovered ? 0.15 : 0.04}
                  style={{ pointerEvents: "none" }}
                />

                {/* Main line */}
                <path
                  d={path}
                  stroke="#ffffff"
                  strokeWidth={isHovered ? 2.5 : 1.5}
                  fill="none"
                  opacity={isHovered ? 1 : 0.5}
                  style={{ pointerEvents: "none" }}
                />

                {/* Animated dashed */}
                <path
                  d={path}
                  stroke="#ffffff"
                  strokeWidth={isHovered ? 2 : 1.5}
                  strokeDasharray="4,8"
                  fill="none"
                  opacity={isHovered ? 0.9 : 0.4}
                  style={{ pointerEvents: "none" }}
                >
                  <animate
                    attributeName="stroke-dashoffset"
                    from="12"
                    to="0"
                    dur="1.2s"
                    repeatCount="indefinite"
                  />
                </path>

                {/* Hit area */}
                <path
                  d={path}
                  stroke="transparent"
                  strokeWidth="20"
                  fill="none"
                  style={{ pointerEvents: "stroke", cursor: "pointer" }}
                  onPointerEnter={() => setHoveredEdge(edge.id)}
                  onPointerLeave={() => setHoveredEdge(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleLink(edge.from, edge.to);
                    showToast("Link diputuskan");
                    setHoveredEdge(null);
                  }}
                />

                {/* Endpoints */}
                <circle cx={x1} cy={y1} r={3} fill="#ffffff" opacity="0.6" style={{ pointerEvents: "none" }} />
                <circle cx={x2} cy={y2} r={3} fill="#ffffff" opacity="0.6" style={{ pointerEvents: "none" }} />

                {/* Disconnect button */}
                {isHovered && (
                  <g
                    style={{ pointerEvents: "auto", cursor: "pointer" }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleLink(edge.from, edge.to);
                      showToast("Link diputuskan");
                      setHoveredEdge(null);
                    }}
                  >
                    <circle
                      cx={midX}
                      cy={midY}
                      r={12}
                      fill="#1a1a1a"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <line
                      x1={midX - 4}
                      y1={midY - 4}
                      x2={midX + 4}
                      y2={midY + 4}
                      stroke="#ffffff"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <line
                      x1={midX + 4}
                      y1={midY - 4}
                      x2={midX - 4}
                      y2={midY + 4}
                      stroke="#ffffff"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </g>
                )}
              </g>
            );
          })}

          {/* Thread preview */}
          {threadActive && fromNode && threadCursor && (
            <>
              <path
                d={`M ${fromNode.x + NODE_W / 2} ${fromNode.y + NODE_H / 2} Q ${(fromNode.x + threadCursor.x) / 2} ${Math.min(fromNode.y, threadCursor.y) - 60}, ${threadCursor.x} ${threadCursor.y}`}
                stroke="#ffffff"
                strokeWidth="8"
                strokeLinecap="round"
                fill="none"
                opacity="0.1"
              />
              <path
                d={`M ${fromNode.x + NODE_W / 2} ${fromNode.y + NODE_H / 2} Q ${(fromNode.x + threadCursor.x) / 2} ${Math.min(fromNode.y, threadCursor.y) - 60}, ${threadCursor.x} ${threadCursor.y}`}
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="8,6"
                fill="none"
              >
                <animate
                  attributeName="stroke-dashoffset"
                  from="14"
                  to="0"
                  dur="0.7s"
                  repeatCount="indefinite"
                />
              </path>
              <circle
                cx={fromNode.x + NODE_W / 2}
                cy={fromNode.y + NODE_H / 2}
                r={5}
                fill="#ffffff"
              />
              <circle
                cx={threadCursor.x}
                cy={threadCursor.y}
                r={6}
                fill="#ffffff"
                opacity="0.3"
              >
                <animate
                  attributeName="r"
                  values="6;10;6"
                  dur="1.2s"
                  repeatCount="indefinite"
                />
              </circle>
              <circle cx={threadCursor.x} cy={threadCursor.y} r={3} fill="#ffffff" />
            </>
          )}

          {threadActive && !fromNode && threadCursor && (
            <>
              <circle
                cx={threadCursor.x}
                cy={threadCursor.y}
                r={12}
                fill="#ffffff"
                opacity="0.15"
              >
                <animate
                  attributeName="r"
                  values="12;18;12"
                  dur="1.4s"
                  repeatCount="indefinite"
                />
              </circle>
              <circle cx={threadCursor.x} cy={threadCursor.y} r={4} fill="#ffffff" />
            </>
          )}
        </svg>

        {/* ============================================================
            NODES — Dark
            ============================================================ */}
        {placedNodes.map((note) => {
          const pos = getPos(note.id);
          if (!pos) return null;

          const isSelected = note.id === selectedNote?.id;
          const isSource = threadFromId === note.id;
          const isDragging = draggingId === note.id;
          const isHovered = hoveredId === note.id;
          const isTarget = !!(threadActive && threadFromId && !isSource);

          const linkedCount = (linkedMap[note.id] || []).length;

          return (
            <div
              key={note.id}
              onPointerDown={(e) => handleNodeDown(e, note.id)}
              onPointerMove={handleNodeMove}
              onPointerUp={handleNodeUp}
              onPointerCancel={handleNodeUp}
              onClick={() => handleNodeClick(note)}
              onDoubleClick={(e) => {
                e.stopPropagation();
                if (!threadActive && !movedRef.current) onOpenNote(note);
              }}
              onContextMenu={(e) => handleNodeContextMenu(e, note.id)}
              onMouseEnter={() => setHoveredId(note.id)}
              onMouseLeave={() => setHoveredId(null)}
              className={`group absolute flex items-center gap-2 rounded-2xl border px-3 py-2 shadow-sm ${
                isSelected || isSource
                  ? "border-white bg-white text-black ring-2 ring-white/20 shadow-lg"
                  : isTarget
                  ? "border-white border-dashed bg-[#0a0a0a] shadow-md animate-pulse-soft"
                  : "border-white/10 bg-[#1a1a1a] hover:border-white/30 hover:shadow-lg"
              } ${isDragging ? "scale-105 shadow-2xl z-10" : ""}`}
              style={{
                left: pos.x,
                top: pos.y,
                width: NODE_W,
                height: NODE_H,
                cursor: isDragging
                  ? "grabbing"
                  : threadActive
                  ? "pointer"
                  : "grab",
                touchAction: "none",
                userSelect: "none",
                WebkitUserSelect: "none",
                transition: isDragging
                  ? "none"
                  : "transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s, border-color 0.2s",
                transform: isDragging
                  ? "scale(1.05)"
                  : isHovered
                  ? "scale(1.02)"
                  : "scale(1)",
              }}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
                  isSelected || isSource
                    ? "bg-black text-white"
                    : isHovered
                    ? "bg-white text-black"
                    : "bg-white/5 text-gray-400"
                }`}
              >
                <FileText size={13} />
              </div>
              <div className="min-w-0 flex-1">
                <p
                  className={`truncate text-[11px] font-semibold leading-tight ${
                    isSelected || isSource ? "text-black" : "text-white"
                  }`}
                >
                  {note.title || "Tanpa judul"}
                </p>
                <p
                  className={`truncate text-[9px] ${
                    isSelected || isSource ? "text-gray-600" : "text-gray-500"
                  }`}
                >
                  {linkedCount > 0
                    ? `${linkedCount} link · ${new Date(
                        note.updated_at
                      ).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                      })}`
                    : new Date(note.updated_at).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                      })}
                </p>
              </div>

              <button
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onRemoveFromGraph(note.id);
                  showToast("Dihapus dari graph");
                }}
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-all ${
                  isSelected || isSource
                    ? "bg-black/10 text-black opacity-100 hover:bg-red-500 hover:text-white"
                    : "bg-white/5 text-gray-400 opacity-0 group-hover:opacity-100 hover:bg-red-500 hover:text-white"
                }`}
                style={{ pointerEvents: "auto" }}
                title="Hapus dari graph"
              >
                <X size={10} />
              </button>
            </div>
          );
        })}
      </div>

      {/* ============================================================
          CONTEXT MENU — Dark
          ============================================================ */}
      {contextMenu && (
        <div
          data-no-pan
          className="absolute z-40 overflow-hidden rounded-xl border border-white/10 bg-[#1a1a1a] shadow-xl"
          style={{
            left: contextMenu.x,
            top: contextMenu.y,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="border-b border-white/5 px-3 py-2">
            <p className="text-[9px] font-medium uppercase tracking-wider text-gray-500">
              Node
            </p>
            <p className="truncate text-[11px] font-semibold text-white">
              {placedNodes.find((n) => n.id === contextMenu.noteId)?.title ||
                "Tanpa judul"}
            </p>
          </div>

          <div className="p-1">
            <button
              onClick={handleDisconnectAll}
              disabled={(linkedMap[contextMenu.noteId] || []).length === 0}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-gray-300 transition-colors hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Unlink size={12} />
              Putuskan semua link (
              {(linkedMap[contextMenu.noteId] || []).length})
            </button>

            <button
              onClick={() => {
                onRemoveFromGraph(contextMenu.noteId);
                setContextMenu(null);
                showToast("Dihapus dari graph");
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-red-400 transition-colors hover:bg-red-500/10"
            >
              <X size={12} />
              Hapus dari graph
            </button>
          </div>
        </div>
      )}

      {/* ============================================================
          ZOOM CONTROLS — Dark
          ============================================================ */}
      <div
        data-no-pan
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute bottom-4 right-4 flex flex-col gap-1 rounded-xl border border-white/10 bg-[#1a1a1a] p-1 shadow-lg"
      >
        <button
          onClick={() => setScale((s) => Math.min(2, s + 0.1))}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <ZoomIn size={14} />
        </button>
        <button
          onClick={() => setScale((s) => Math.max(0.5, s - 0.1))}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <ZoomOut size={14} />
        </button>
        <button
          onClick={() => {
            setScale(1);
            setOffset({ x: 0, y: 0 });
          }}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <RotateCcw size={12} />
        </button>
      </div>

      {/* SCALE */}
      <div className="absolute bottom-4 left-4 rounded-md border border-white/10 bg-[#1a1a1a]/90 px-2.5 py-1 text-[10px] font-medium text-gray-300 shadow-sm backdrop-blur">
        {Math.round(scale * 100)}%
      </div>

      {/* HINT */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-white/10 bg-[#1a1a1a]/90 px-3 py-1.5 text-[9px] font-medium text-gray-400 shadow-sm backdrop-blur">
        Klik garis untuk putuskan · Klik kanan node untuk opsi lain
      </div>

      {/* EMPTY STATE */}
      {placedNodes.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="rounded-3xl border-2 border-dashed border-white/10 bg-white/[0.02] px-10 py-8 text-center backdrop-blur-sm">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white/5">
              <Link2 size={24} className="text-gray-500" />
            </div>
            <p className="text-sm font-semibold text-gray-200">Graph Kosong</p>
            <p className="mt-1 text-[11px] leading-relaxed text-gray-500">
              Drag catatan dari sidebar ke sini
              <br />
              untuk mulai membuat graph
            </p>
          </div>
        </div>
      )}
    </div>
  );
}