"use client";

import { MoreHorizontal } from "lucide-react";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Connection, ConnectionEdge } from "@/lib/connectivity";

export default function TimelineCard({
  nodes,
  edges,
  loading,
}: {
  nodes: Connection[];
  edges: ConnectionEdge[];
  loading: boolean;
}) {
  const data = Array.from({ length: 14 }, (_, i) => ({
    day: i,
    papers: 2 + Math.sin(i / 1.5) * 2 + Math.random() * 2,
    notes: 5 + Math.cos(i / 2) * 3 + Math.random() * 3,
  }));

  const stats = [
    { label: "Paper", value: "+12", delta: "↑ 8%" },
    { label: "Catatan", value: "+34", delta: "↑ 15%" },
    { label: "Diskusi", value: "+89", delta: "↑ 22%" },
  ];

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
      <div className="mb-5 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">
          Timeline Aktivitas
        </h3>
        <button className="text-gray-500 transition-colors hover:text-white">
          <MoreHorizontal size={16} />
        </button>
      </div>

      <div className="mb-5 grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="min-w-0">
            <p className="truncate text-[11px] font-medium text-gray-500">
              {s.label}
            </p>
            <p className="truncate text-lg font-bold text-white">
              {s.value}
            </p>
            <p className="truncate text-[11px] font-medium text-emerald-400">
              {s.delta}
            </p>
          </div>
        ))}
      </div>

      {/* Chart — warna sama dengan Notebook: violet + blue */}
      <div className="h-32 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 6, right: 4, bottom: 0, left: 4 }}
          >
            <defs>
              {/* Catatan — violet */}
              <linearGradient id="tlViolet" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.4} />
                <stop offset="100%" stopColor="#a78bfa" stopOpacity={0} />
              </linearGradient>
              {/* Paper — blue */}
              <linearGradient id="tlBlue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#60a5fa" stopOpacity={0.32} />
                <stop offset="100%" stopColor="#60a5fa" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="day" hide />
            <YAxis hide />
            <Tooltip
              contentStyle={{
                background: "#1a1a1a",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 8,
                fontSize: 11,
                color: "#ffffff",
              }}
              labelStyle={{ color: "#9ca3af" }}
              itemStyle={{ color: "#ffffff" }}
            />
            <Area
              type="monotone"
              dataKey="notes"
              stroke="#a78bfa"
              strokeWidth={2}
              fill="url(#tlViolet)"
            />
            <Area
              type="monotone"
              dataKey="papers"
              stroke="#60a5fa"
              strokeWidth={2}
              fill="url(#tlBlue)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}