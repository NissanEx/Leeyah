"use client";

import { FileText, BookOpen, Bookmark, ArrowUp } from "lucide-react";
import type { DashboardStats } from "./useDashboardData";

type Props = {
  stats: DashboardStats;
  loading: boolean;
};

export default function StatCards({ stats, loading }: Props) {
  const cards = [
    {
      label: "Jurnal Dibaca",
      value: stats.jurnalDibaca,
      icon: FileText,
      trend: "+13.5%",
    },
    {
      label: "Total Notebook",
      value: stats.notebookCount,
      icon: BookOpen,
      trend: "+2",
    },
    {
      label: "Referensi",
      value: stats.referensiDisimpan,
      icon: Bookmark,
      trend: "+12%",
    },
  ];

  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="relative overflow-hidden rounded-2xl border border-white/20 bg-black/30 p-3 shadow-lg backdrop-blur-md transition-all hover:bg-black/40 sm:p-4"
          >
            <div className="mb-3 flex items-start justify-between gap-1">
              <p className="text-[9px] font-medium leading-tight text-gray-300 sm:text-[10px]">
                {card.label}
              </p>
              <Icon
                size={14}
                strokeWidth={1.8}
                className="text-gray-400"
              />
            </div>

            <p className="mb-1.5 text-xl font-bold tracking-tight text-white sm:text-2xl">
              {loading ? "—" : card.value.toLocaleString("id-ID")}
            </p>

            <div className="flex items-center gap-0.5 text-[9px] text-emerald-400 sm:text-[10px]">
              <ArrowUp size={9} strokeWidth={2.5} />
              <span className="font-semibold">{card.trend}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}