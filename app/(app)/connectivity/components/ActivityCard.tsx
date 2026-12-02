"use client";

import { MoreHorizontal, FileText, MessageSquare, Notebook } from "lucide-react";
import type { Connection, ConnectionEdge } from "@/lib/connectivity";

export default function ActivityCard({
  nodes,
  edges,
  loading,
}: {
  nodes: Connection[];
  edges: ConnectionEdge[];
  loading: boolean;
}) {
  const papersCount = 47;
  const notesCount = 128;
  const discussionsCount = edges.filter((e) => e.status === "accepted").length;

  const stats = [
    { label: "Paper", value: papersCount, Icon: FileText },
    { label: "Catatan", value: notesCount, Icon: Notebook },
    { label: "Diskusi", value: discussionsCount, Icon: MessageSquare },
  ];

  const bars = [3, 5, 4, 7, 6, 8, 5, 7, 6, 4, 6, 8, 7, 5, 6, 7, 4, 6, 5, 8, 7, 6];
  const maxBar = Math.max(...bars);

  return (
    <div className="rounded-2xl border border-white/20 bg-black/30 p-5 shadow-lg backdrop-blur-md">
      <div className="mb-5 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Aktivitas Tim</h3>
        <button className="text-gray-400 transition-colors hover:text-white">
          <MoreHorizontal size={16} />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {stats.map(({ label, value, Icon }) => (
          <div
            key={label}
            className="min-w-0 rounded-xl bg-white/5 px-3 py-4 border border-white/5"
          >
            <div className="mb-2 flex items-center gap-1.5">
              <Icon size={12} className="shrink-0 text-gray-300" />
              <p className="truncate text-[10px] font-medium text-gray-300">
                {label}
              </p>
            </div>
            <p className="truncate text-xl font-bold leading-none text-white">
              {loading ? "—" : value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-5 border-t border-white/10 pt-4">
        <div className="flex items-end gap-[3px]">
          {bars.map((h, i) => {
            const ratio = h / maxBar;
            const color = i < bars.length / 2 ? "#a78bfa" : "#60a5fa";

            return (
              <div
                key={i}
                className="flex-1 rounded-sm transition-all duration-300 hover:opacity-100"
                style={{
                  height: `${h * 3.5}px`,
                  background: `linear-gradient(to top, ${color}, ${color}80)`,
                  opacity: 0.3 + ratio * 0.7,
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}