"use client";

import UserNodeCard from "./UserNodeCard";
import { useEffect, useRef, useState, useCallback } from "react";
import { Loader2, Trash2, Braces, Bookmark, MessageSquare, Link2, RefreshCw, Plus, Minus, Search } from "lucide-react";
import {
  respondConnection,
  deleteConnection,
  cancelConnectionRequest,
  getAllNodePositions,
  saveNodePosition,
  type Connection,
  type ConnectionEdge,
  type NodePositionMap,
} from "@/lib/connectivity";
import {
  useThreadTool,
  type ThreadState,
} from "./ThreadTool";

// 👇 IMPORT USER SEARCH BOX
import UserSearchBox from "./UserSearchBox";

type Props = {
  nodes: Connection[];
  edges: ConnectionEdge[];
  currentUserId: string | null;
  onRefresh: () => void;
  onRefreshAfterDisconnect?: () => void;
  onNodeRemoved?: (nodeId: string) => void;
  onThreadStateChange?: (state: ThreadState) => void;
  onOpenDiscussion?: () => void;
  onOpenConnections?: () => void;
  onRefreshClick?: () => void;
  // 👇 PROPS BARU UNTUK SEARCH
  onSearchSent?: () => void;
  searchRefreshKey?: number;
};

type PositionedNode = Connection & { x: number; y: number; };

const NODE_W = 180;
const NODE_H = 60;
const H_GAP = 40;
const V_GAP = 100;
const GRID_COLS = 4;

const THREAD_CURSOR = `url("data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <circle cx="16" cy="16" r="9" fill="#1a1a1a" stroke="#ffffff" stroke-width="2"/>
  <path d="M16 7 Q 20 10, 16 13 Q 12 16, 16 19 Q 20 22, 16 25" stroke="#ffffff" stroke-width="1.5" fill="none"/>
  <path d="M7 16 Q 10 20, 13 16 Q 16 12, 19 16 Q 22 20, 25 16" stroke="#ffffff" stroke-width="1.5" fill="none"/>
  <circle cx="16" cy="16" r="2" fill="#ffffff"/>
</svg>
`)}") 16 16, crosshair`;

function autoPosition(index: number) {
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  return { x: col * (NODE_W + H_GAP) + 60, y: row * (NODE_H + V_GAP) + 60 };
}

function getBoxEdgePoint(fromCx: number, fromCy: number, toCx: number, toCy: number, halfW: number, halfH: number) {
  const dx = toCx - fromCx;
  const dy = toCy - fromCy;
  if (dx === 0 && dy === 0) return { x: fromCx, y: fromCy };
  const tx = dx !== 0 ? halfW / Math.abs(dx) : Infinity;
  const ty = dy !== 0 ? halfH / Math.abs(dy) : Infinity;
  const t = Math.min(tx, ty, 0.5);
  return { x: fromCx + dx * t, y: fromCy + dy * t };
}

export default function NetworkGraph({
  nodes, edges, currentUserId, onRefresh, onRefreshAfterDisconnect, onNodeRemoved, onThreadStateChange, onOpenDiscussion, onOpenConnections, onRefreshClick,
  onSearchSent, searchRefreshKey // 👈 Tangkap props baru
}: Props) {
  const [positions, setPositions] = useState<PositionedNode[]>([]);
  const [savedPositions, setSavedPositions] = useState<NodePositionMap>({});
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [panning, setPanning] = useState(false);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [threadCursor, setThreadCursor] = useState<{ x: number; y: number; } | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [disconnecting, setDisconnecting] = useState(false);
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const panRef = useRef({ x: 0, y: 0, offsetX: 0, offsetY: 0 });
  const nodeDragRef = useRef({ id: "", startX: 0, startY: 0, nodeX: 0, nodeY: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const thread = useThreadTool({ currentUserId, onRequestSent: onRefresh });

  useEffect(() => {
    onThreadStateChange?.({ active: thread.active, fromId: thread.fromId });
  }, [thread.active, thread.fromId, onThreadStateChange]);

  useEffect(() => {
    if (!currentUserId) return;
    try {
      const saved = localStorage.getItem(`hidden-nodes-${currentUserId}`);
      if (saved) setHiddenIds(new Set(JSON.parse(saved)));
    } catch (err) {}
  }, [currentUserId]);

  useEffect(() => {
    if (!currentUserId) return;
    try { localStorage.setItem(`hidden-nodes-${currentUserId}`, JSON.stringify(Array.from(hiddenIds))); } catch (err) {}
  }, [hiddenIds, currentUserId]);

  const handleRemoveNode = useCallback((nodeId: string) => {
      setHiddenIds((prev) => { const next = new Set(prev); next.add(nodeId); return next; });
      onNodeRemoved?.(nodeId);
    }, [onNodeRemoved]
  );

  useEffect(() => {
    const load = async () => {
      try { const saved = await getAllNodePositions(); setSavedPositions(saved); } catch (err) {}
    };
    load();
  }, []);

  useEffect(() => {
    setPositions((prev) => {
      const prevMap = new Map(prev.map((p) => [p.id, p]));
      const nodesWithIndex = nodes.map((node, idx) => ({ node, idx }));
      return nodesWithIndex.map(({ node, idx }) => {
        const existing = prevMap.get(node.id);
        if (existing) return { ...existing, ...node };
        const saved = savedPositions[node.id];
        if (saved) return { ...node, x: saved.x, y: saved.y };
        const pos = autoPosition(idx);
        return { ...node, ...pos };
      });
    });
  }, [nodes, savedPositions]);

  const handleCanvasPointerDown = (e: React.PointerEvent) => {
    setSelectedNodeId(null);
    if ((e.target as HTMLElement).closest("[data-no-pan]")) return;
    if (thread.active) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    setPanning(true);
    panRef.current = { x: e.clientX, y: e.clientY, offsetX: offset.x, offsetY: offset.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const canvasX = e.clientX - rect.left - offset.x;
    const canvasY = e.clientY - rect.top - offset.y;
    if (thread.active) { setThreadCursor({ x: canvasX, y: canvasY }); return; }
    if (!panning) return;
    const dx = e.clientX - panRef.current.x;
    const dy = e.clientY - panRef.current.y;
    setOffset({ x: panRef.current.offsetX + dx, y: panRef.current.offsetY + dy });
  };

  const handleCanvasPointerUp = (e: React.PointerEvent) => {
    setPanning(false);
    try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch {}
  };

  const handleNodePointerDown = useCallback((e: React.PointerEvent, nodeId: string) => {
      if (thread.active) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (e.pointerType === "touch") e.preventDefault();
      e.stopPropagation();
      const node = positions.find((p) => p.id === nodeId);
      if (!node) return;
      try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch {}
      setDraggingNodeId(nodeId);
      nodeDragRef.current = { id: nodeId, startX: e.clientX, startY: e.clientY, nodeX: node.x, nodeY: node.y };
    }, [thread.active, positions]
  );

  const handleNodePointerMove = useCallback((e: React.PointerEvent) => {
      if (!draggingNodeId) return;
      if (e.pointerType === "touch") e.preventDefault();
      const dx = (e.clientX - nodeDragRef.current.startX) / scale;
      const dy = (e.clientY - nodeDragRef.current.startY) / scale;
      setPositions((prev) => prev.map((p) => p.id === draggingNodeId ? { ...p, x: nodeDragRef.current.nodeX + dx, y: nodeDragRef.current.nodeY + dy } : p));
    }, [draggingNodeId, scale]
  );

  const handleNodePointerUp = useCallback((e: React.PointerEvent) => {
      const draggedId = draggingNodeId;
      setDraggingNodeId(null);
      try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch {}
      if (draggedId) {
        const node = positions.find((p) => p.id === draggedId);
        if (node) {
          setSavedPositions((prev) => ({ ...prev, [draggedId]: { x: node.x, y: node.y } }));
          saveNodePosition(draggedId, node.x, node.y).catch((err) => console.error(err));
        }
      }
    }, [draggingNodeId, positions]
  );

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setScale((s) => Math.min(2, Math.max(0.5, s + delta)));
  };

  const handleNodeClick = useCallback(async (nodeId: string) => {
      if (draggingNodeId) return;
      setSelectedNodeId((prev) => (prev === nodeId ? null : nodeId));
      await thread.handleNodeClick(nodeId);
    }, [thread, draggingNodeId]
  );

  const handleNodeDisconnect = async (edge: ConnectionEdge, node: Connection) => {
    if (thread.active) return;
    const isPending = edge.status === "pending";
    const msg = isPending ? `Batalkan permintaan ke ${node.name || "pengguna"}?` : `Putuskan koneksi dengan ${node.name || "pengguna"}?`;
    if (!confirm(msg)) return;
    setDisconnecting(true);
    try {
      await deleteConnection(edge.id);
      onNodeRemoved?.(node.id);
      if (onRefreshAfterDisconnect) onRefreshAfterDisconnect();
      else onRefresh();
    } catch (err) { alert("Gagal: " + (err instanceof Error ? err.message : "Unknown")); }
    finally { setDisconnecting(false); }
  };

  const handleReset = useCallback(async () => {
    setScale(1); setOffset({ x: 0, y: 0 }); setHiddenIds(new Set());
    if (currentUserId) { try { localStorage.removeItem(`hidden-nodes-${currentUserId}`); } catch {} }
    setSelectedNodeId(null);
    const newPositions = positions.map((p, idx) => ({ ...p, ...autoPosition(idx) }));
    setPositions(newPositions);
    const newSaved: NodePositionMap = {};
    newPositions.forEach((p) => { newSaved[p.id] = { x: p.x, y: p.y }; });
    setSavedPositions(newSaved);
    try { await Promise.all(newPositions.map((p) => saveNodePosition(p.id, p.x, p.y))); } catch (err) {}
    thread.cancel();
  }, [positions, thread, currentUserId]);

  const getPos = (id: string) => positions.find((p) => p.id === id);
  const fromNode = thread.fromId ? getPos(thread.fromId) : null;
  const cursorStyle = thread.active ? THREAD_CURSOR : panning ? "grabbing" : draggingNodeId ? "grabbing" : "grab";
  const visiblePositions = positions.filter((n) => !hiddenIds.has(n.id));

  return (
    <div
      ref={containerRef}
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handleCanvasPointerMove}
      onPointerUp={handleCanvasPointerUp}
      onPointerCancel={handleCanvasPointerUp}
      onWheel={handleWheel}
      className="relative h-full w-full overflow-hidden bg-transparent"
      style={{
        backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.15) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
        cursor: cursorStyle,
        touchAction: "none",
        overscrollBehavior: "none",
      }}
    >
      
      {/* 👇 FLOATING TOOLBAR DENGAN USER SEARCH BOX */}
      <div data-no-pan onPointerDown={(e) => e.stopPropagation()} className="absolute left-6 top-6 z-20 flex items-center gap-1.5 rounded-2xl border border-white/10 bg-[#1C1F26]/80 p-1.5 shadow-2xl backdrop-blur-xl">
        <button className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-300 hover:bg-white/10 hover:text-white transition-colors" title="Graph">
          <Braces size={20} />
        </button>
        <button className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-300 hover:bg-white/10 hover:text-white transition-colors" title="Bookmark">
          <Bookmark size={20} />
        </button>
        <button onClick={onOpenDiscussion} className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-300 hover:bg-white/10 hover:text-white transition-colors" title="Diskusi">
          <MessageSquare size={20} />
        </button>
        <div className="mx-1 h-6 w-px bg-white/10" />
        <button onClick={onOpenConnections} className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-300 hover:bg-white/10 hover:text-white transition-colors" title="Koneksi">
          <Link2 size={20} />
        </button>
        <button onClick={onRefreshClick} className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-300 hover:bg-white/10 hover:text-white transition-colors" title="Refresh">
          <RefreshCw size={20} className={disconnecting ? "animate-spin" : ""} />
        </button>
        
        {/* 👇 USER SEARCH BOX DIMASUKKAN KE SINI */}
        <div className="mx-1 h-6 w-px bg-white/10" />
        <UserSearchBox 
          onSent={onSearchSent} 
          refreshKey={searchRefreshKey} 
        />
      </div>

      {/* SVG EDGES */}
      <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transition: panning ? "none" : "transform 0.1s ease" }}>
        <svg className="pointer-events-none absolute left-0 top-0" width="6000" height="6000" style={{ overflow: "visible" }}>
          {edges.filter((e) => e.status === "accepted").map((edge) => {
            const from = getPos(edge.requesterId); const to = getPos(edge.addresseeId);
            if (!from || !to || hiddenIds.has(from.id) || hiddenIds.has(to.id)) return null;
            // 👇 Titik tengah avatar (karena avatar berada di kiri dengan ukuran 40px)
            const fromCx = from.x + 20; 
            const fromCy = from.y + NODE_H / 2; 
            const toCx = to.x + 20; 
            const toCy = to.y + NODE_H / 2;
            
            // 👇 Anggap avatar sebagai lingkaran/kotak berukuran 40x40 (radius 20)
            const p1 = getBoxEdgePoint(fromCx, fromCy, toCx, toCy, 20, 20); 
            const p2 = getBoxEdgePoint(toCx, toCy, fromCx, fromCy, 20, 20);
            const midX = (p1.x + p2.x) / 2; const midY = (p1.y + p2.y) / 2;
            return (
              <g key={edge.id}>
                <path d={`M ${p1.x} ${p1.y} Q ${midX} ${midY}, ${p2.x} ${p2.y}`} stroke="rgba(255,255,255,0.4)" strokeWidth="2" fill="none" />
                <circle cx={p1.x} cy={p1.y} r={3} fill="rgba(255,255,255,0.6)" />
                <circle cx={p2.x} cy={p2.y} r={3} fill="rgba(255,255,255,0.6)" />
              </g>
            );
          })}

          {edges.filter((e) => e.status === "pending").map((edge) => {
            const from = getPos(edge.requesterId); const to = getPos(edge.addresseeId);
            if (!from || !to || hiddenIds.has(from.id) || hiddenIds.has(to.id)) return null;
            // 👇 Titik tengah avatar (karena avatar berada di kiri dengan ukuran 40px)
            const fromCx = from.x + 20; 
            const fromCy = from.y + NODE_H / 2; 
            const toCx = to.x + 20; 
            const toCy = to.y + NODE_H / 2;
            
            // 👇 Anggap avatar sebagai lingkaran/kotak berukuran 40x40 (radius 20)
            const p1 = getBoxEdgePoint(fromCx, fromCy, toCx, toCy, 20, 20); 
            const p2 = getBoxEdgePoint(toCx, toCy, fromCx, fromCy, 20, 20);
              return <line key={edge.id} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="rgba(255,255,255,0.6)" strokeWidth="2" strokeDasharray="5,5" />;
          })}

          {thread.active && fromNode && threadCursor && (
            <>
              {(() => {
                const sx = fromNode.x + NODE_W / 2; const sy = fromNode.y + NODE_H / 2; const tx = threadCursor.x; const ty = threadCursor.y;
                const cx1 = sx + (tx - sx) * 0.3; const cy1 = sy - 30; const cx2 = tx - (tx - sx) * 0.3; const cy2 = ty + 30;
                const path = `M ${sx} ${sy} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${tx} ${ty}`;
                return (
                  <>
                    <path d={path} stroke="#ffffff" strokeWidth="10" strokeLinecap="round" fill="none" opacity="0.15" />
                    <path d={path} stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="10,8" fill="none">
                      <animate attributeName="stroke-dashoffset" from="18" to="0" dur="0.8s" repeatCount="indefinite" />
                    </path>
                    <circle cx={sx} cy={sy} r={6} fill="none" stroke="#ffffff" strokeWidth="2">
                      <animate attributeName="r" from="6" to="18" dur="1.2s" repeatCount="indefinite" />
                      <animate attributeName="opacity" from="0.8" to="0" dur="1.2s" repeatCount="indefinite" />
                    </circle>
                    <circle cx={sx} cy={sy} r={5} fill="#ffffff" />
                    <circle cx={tx} cy={ty} r={14} fill="#ffffff" opacity="0.2">
                      <animate attributeName="r" values="14;18;14" dur="1.5s" repeatCount="indefinite" />
                    </circle>
                    <circle cx={tx} cy={ty} r={5} fill="#ffffff" />
                    <circle cx={tx} cy={ty} r={2} fill="#1C1F26" />
                  </>
                );
              })()}
            </>
          )}
        </svg>

        {/* NODES */}
        {visiblePositions.map((node) => {
          const isMe = node.id === currentUserId;
          const isSource = thread.fromId === node.id;
          const isTarget = !!(thread.active && thread.fromId && !isSource && !isMe);
          const isDragging = draggingNodeId === node.id;
          const anyEdge = !isMe && currentUserId ? edges.find((e) => (e.requesterId === currentUserId && e.addresseeId === node.id) || (e.addresseeId === currentUserId && e.requesterId === node.id)) : undefined;
          const hasAnyEdge = edges.some((e) => (e.requesterId === node.id || e.addresseeId === node.id) && (e.status === "accepted" || e.status === "pending"));
          const isOrphan = !isMe && !hasAnyEdge;

          return (
            <UserNodeCard 
              key={node.id} node={node} isMe={isMe} isSource={isSource} isTarget={isTarget} isDragging={isDragging} isSelected={selectedNodeId === node.id} 
              width={NODE_W} height={NODE_H} cursor={thread.active ? cursorStyle : isDragging ? "grabbing" : "grab"} style={{ left: node.x, top: node.y }} 
              onPointerDown={(e: any) => handleNodePointerDown(e, node.id)} onPointerMove={handleNodePointerMove} onPointerUp={handleNodePointerUp} onPointerCancel={handleNodePointerUp} 
              onClick={(e: any) => { e.stopPropagation(); handleNodeClick(node.id); }} 
              onDisconnect={anyEdge ? () => handleNodeDisconnect(anyEdge, node) : undefined} 
              onRemove={isOrphan ? () => handleRemoveNode(node.id) : undefined} 
            />
          );
        })}
      </div>

      <div data-no-pan onPointerDown={(e) => e.stopPropagation()} className="absolute bottom-10 right-6 flex flex-col gap-1 rounded-xl border border-white/20 bg-[#1C1F26]/80 p-1.5 shadow-2xl backdrop-blur-xl" style={{ cursor: "default" }}>
        <button type="button" onClick={() => setScale((s) => Math.min(2, s + 0.1))} className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-300 hover:bg-white/10 hover:text-white" title="Zoom in"><Plus size={16} /></button>
        <button type="button" onClick={() => setScale((s) => Math.max(0.5, s - 0.1))} className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-300 hover:bg-white/10 hover:text-white" title="Zoom out"><Minus size={16} /></button>
        <button type="button" onClick={handleReset} className="flex h-8 w-8 items-center justify-center rounded-lg text-[10px] font-bold text-gray-300 hover:bg-white/10 hover:text-white" title="Reset view">RESET</button>
      </div>

      {disconnecting && (
        <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-black/40 backdrop-blur-[1px]">
          <div className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-black shadow-lg"><Loader2 size={12} className="animate-spin" /> Memutuskan...</div>
        </div>
      )}
    </div>
  );
}