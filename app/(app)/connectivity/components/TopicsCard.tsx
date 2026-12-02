"use client";

import { MoreHorizontal } from "lucide-react";
import { PieChart, Pie, Cell } from "recharts";
import type { Connection } from "@/lib/connectivity";

// Warna lebih hidup — biru, ungu, teal (tidak monoton hitam-putih)
const COLORS = ["#60a5fa", "#a78bfa", "#34d399"];

export default function TopicsCard({
  nodes,
  loading,
}: {
  nodes: Connection[];
  loading: boolean;
}) {
  const data = [
    { name: "AI & ML", value: 45 },
    { name: "Sosial Media", value: 33 },
    { name: "Kesehatan", value: 22 },
  ];

  return (
    <div className="flex min-h-[160px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02] p-4">
      {/* Header */}
      <div className="mb-3 flex shrink-0 items-center justify-between">
        <h3 className="text-sm font-semibold text-white">
          Topik Riset Tim
        </h3>
        <button
          type="button"
          className="text-gray-500 transition-colors hover:text-white"
          aria-label="Menu"
        >
          <MoreHorizontal size={16} />
        </button>
      </div>

      {/* Body */}
      <div className="flex flex-1 items-center gap-4">
        {/* Donut chart */}
        <div className="relative h-[88px] w-[88px] shrink-0">
          <PieChart width={88} height={88}>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={26}
              outerRadius={42}
              paddingAngle={2}
              dataKey="value"
              stroke="none"
            >
              {data.map((_, i) => (
                <Cell key={i} fill={COLORS[i]} />
              ))}
            </Pie>
          </PieChart>

          {/* Label tengah */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <p className="text-[9px] font-medium text-gray-500">Total</p>
            <p className="text-xs font-bold text-white">
              {loading ? "—" : "100%"}
            </p>
          </div>
        </div>

        {/* Legend */}
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {data.map((d, i) => (
            <div
              key={d.name}
              className="flex items-center justify-between gap-2"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{
                    background: COLORS[i],
                    boxShadow: `0 0 8px ${COLORS[i]}80`,
                  }}
                />
                <p className="truncate text-xs text-gray-300">{d.name}</p>
              </div>
              <p className="shrink-0 text-sm font-bold text-white">
                {d.value}%
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}