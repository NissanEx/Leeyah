"use client";

import { Loader2 } from "lucide-react";
import type { RecentItem } from "./useDashboardData";

type Props = {
  items: RecentItem[];
  loading: boolean;
};

export default function RecentActivityTable({ items, loading }: Props) {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-white/20 bg-black/30 p-4 shadow-lg backdrop-blur-md sm:p-5">
      {/* Header */}
      <div className="mb-3 flex shrink-0 items-center justify-between">
        <h2 className="text-sm font-bold tracking-tight text-white sm:text-base">
          Recent Activity
        </h2>
        <button className="text-[10px] font-medium text-gray-300 hover:text-white sm:text-xs">
          View all →
        </button>
      </div>

      {loading && (
        <div className="flex justify-center py-6">
          <Loader2 size={16} className="animate-spin text-gray-300" />
        </div>
      )}

      {!loading && items.length === 0 && (
        <p className="py-6 text-center text-[11px] text-gray-400">
          Belum ada aktivitas
        </p>
      )}

      {!loading && items.length > 0 && (
        /* 
           PERBAIKAN: 
           Menambahkan class khusus untuk scrollbar (webkit) agar transparan & tipis.
           Menambah pr-2 agar teks tidak menempel ke scrollbar.
        */
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden pr-2 
          [scrollbar-width:thin] 
          [scrollbar-color:rgba(255,255,255,0.2)_transparent] 
          [&::-webkit-scrollbar]:w-1.5 
          [&::-webkit-scrollbar-track]:bg-transparent 
          [&::-webkit-scrollbar-thumb]:rounded-full 
          [&::-webkit-scrollbar-thumb]:bg-white/20 
          hover:[&::-webkit-scrollbar-thumb]:bg-white/40"
        >
          {/* Desktop table */}
          <table className="hidden w-full sm:table">
            {/* PERBAIKAN: Header tabel diberi background blur agar saat di-scroll rapi */}
            <thead className="sticky top-0 z-10 bg-[#1C1F26]/80 backdrop-blur-md">
              <tr className="border-b border-white/10 text-left">
                <th className="pb-2.5 pt-2 pl-1 text-[10px] font-medium uppercase tracking-widest text-gray-400">
                  Judul
                </th>
                <th className="pb-2.5 pt-2 text-[10px] font-medium uppercase tracking-widest text-gray-400">
                  Tanggal
                </th>
                <th className="pb-2.5 pt-2 text-[10px] font-medium uppercase tracking-widest text-gray-400">
                  Tipe
                </th>
                <th className="pb-2.5 pt-2 text-[10px] font-medium uppercase tracking-widest text-gray-400">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-white/10 last:border-b-0 transition-colors hover:bg-white/5"
                >
                  <td className="py-3 pr-4 pl-1 text-xs font-medium text-gray-200">
                    <div className="max-w-[280px] truncate">{row.title}</div>
                  </td>
                  <td className="py-3 pr-4 text-xs text-gray-300">
                    {row.date}
                  </td>
                  <td className="py-3 pr-4 text-xs text-gray-300">
                    {row.type}
                  </td>
                  <td className="py-3">
                    <span className="text-xs text-gray-300">
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Mobile list */}
          <div className="flex flex-col gap-2 sm:hidden">
            {items.map((row) => (
              <div
                key={row.id}
                className="flex items-start gap-2 rounded-xl border border-white/10 bg-white/5 p-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="mb-1 line-clamp-1 text-[11px] font-semibold text-white">
                    {row.title}
                  </p>
                  <p className="mb-1 text-[9px] text-gray-400">{row.date}</p>
                  <p className="text-[9px] text-gray-400">
                    {row.type} · {row.status}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}