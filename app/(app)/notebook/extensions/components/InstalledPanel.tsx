"use client";

import { useRouter } from "next/navigation";
import { Check, PackageOpen } from "lucide-react";
import type { Extension } from "../../components/extensions-data";

type Props = {
  extensions: Extension[];
  activeId?: string;
};

export default function InstalledPanel({ extensions, activeId }: Props) {
  const router = useRouter();
  const installed = extensions.filter((ext) => ext.installed);

  /* ============================================================
     EMPTY STATE
     ============================================================ */
  if (installed.length === 0) {
  return (
    <div className="flex items-center gap-2 px-2 py-2">
      <PackageOpen size={16} className="text-gray-900" strokeWidth={2} />
      <p className="text-xs font-medium text-gray-900">
        Belum ada extension terpasang
      </p>
    </div>
  );
}

  /* ============================================================
     MAIN PANEL — Icon only, horizontal scroll
     ============================================================ */
  return (
    <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
      {/* ============================================================
          HEADER
          ============================================================ */}
      <div className="flex items-center justify-between px-3 pb-1 pt-3">
        <div className="flex items-center gap-1.5">
          <Check size={12} className="text-emerald-500" strokeWidth={3} />
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
            Terpasang
          </span>
        </div>
        <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600">
          {installed.length}
        </span>
      </div>

      {/* ============================================================
          ICON ROW — horizontal scroll, no text
          ============================================================ */}
      <div className="overflow-x-auto px-3 pb-3 pt-2 [scrollbar-width:thin] [scrollbar-color:#d1d5db_transparent] [&::-webkit-scrollbar]:h-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-300 hover:[&::-webkit-scrollbar-thumb]:bg-gray-400">
        <div className="flex gap-2.5">
          {installed.map((ext) => {
            const Icon = ext.icon;
            const [iconBg, iconFg] = ext.color.split(" ");
            const active = activeId === ext.id;

            return (
              <button
  key={ext.id}
  type="button"
  onClick={() => router.push(`/notebook/extensions/${ext.id}`)}
  title={ext.name}
  aria-label={ext.name}
  className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-all ${
    active
      ? `${iconBg} ${iconFg} ring-2 ring-[#1e88e5] ring-offset-2`
      : `${iconBg} ${iconFg} hover:scale-105 hover:shadow-md` }`}
              >
                <Icon size={20} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}