"use client";

import { MoreHorizontal } from "lucide-react";
import type { Connection } from "@/lib/connectivity";

export default function UsersCard({
  nodes,
  loading,
}: {
  nodes: Connection[];
  loading: boolean;
}) {
  const totalUsers = nodes.length;
  const bars = [3, 5, 4, 7, 6, 8, 5, 7, 6, 4, 6, 8, 7, 5, 6];
  const bars2 = [2, 3, 3, 4, 5, 4, 3, 5, 4, 3, 4, 5, 6, 4, 5];

  return (
    <div className="overflow-hidden rounded-2xl border border-white/20 bg-black/30 p-4 shadow-lg backdrop-blur-md">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-semibold text-white">Users</h3>
        <button className="text-gray-400 hover:text-white">
          <MoreHorizontal size={14} />
        </button>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-3">
        <div>
          <p className="text-[9px] uppercase tracking-wider text-gray-400">
            Today
          </p>
          <p className="text-lg font-bold leading-tight text-white">
            {loading ? "—" : totalUsers}
          </p>
          <p className="text-[9px] font-medium text-emerald-400">+2.65%</p>
        </div>

        <div className="flex items-end gap-[2px]">
          {bars.map((h, i) => (
            <div
              key={i}
              className="w-full rounded-sm bg-white/40"
              style={{
                height: `${h * 3}px`,
                opacity: 0.3 + (h / 10) * 0.7,
              }}
            />
          ))}
        </div>
      </div>

      <div className="mb-3">
        <p className="mb-1 text-[9px] text-gray-400">Users per minute</p>
        <div className="flex items-end gap-[2px]">
          {bars2.map((h, i) => (
            <div
              key={i}
              className="w-full rounded-sm bg-white/20"
              style={{ height: `${h * 2}px` }}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-3">
        <div>
          <p className="text-[9px] text-gray-400">Denpasar</p>
          <p className="text-xs font-semibold text-white">10.304</p>
        </div>
        <div>
          <p className="text-[9px] text-gray-400">Badung</p>
          <p className="text-xs font-semibold text-white">10.032</p>
        </div>
        <div>
          <p className="text-[9px] text-gray-400">Ubud</p>
          <p className="text-xs font-semibold text-white">2.934</p>
        </div>
      </div>
    </div>
  );
}