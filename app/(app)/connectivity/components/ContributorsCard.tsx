"use client";

import { MoreHorizontal, Crown } from "lucide-react";
import type { Connection } from "@/lib/connectivity";

export default function ContributorsCard({
  nodes,
  loading,
}: {
  nodes: Connection[];
  loading: boolean;
}) {
  const topContributors = nodes.slice(0, 10).map((node, i) => ({
    ...node,
    contribution: [32, 28, 19, 12, 9, 8, 7, 6, 5, 4][i] ?? 3,
  }));

  const maxContribution = Math.max(
    ...topContributors.map((c) => c.contribution),
    1
  );

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
      <div className="mb-5 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Kontributor Top</h3>
        <button className="text-gray-500 transition-colors hover:text-white">
          <MoreHorizontal size={16} />
        </button>
      </div>

      <div className="space-y-4">
        {loading ? (
          <p className="py-4 text-center text-xs text-gray-500">Memuat...</p>
        ) : (
          topContributors.map((c, i) => (
            <div key={c.id} className="flex items-start gap-3.5">
              <div className="relative shrink-0">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-white/20 to-white/5 text-xs font-bold text-white ring-1 ring-white/10">
                  {c.initials}
                </div>
                {i === 0 && (
                  <div className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 ring-2 ring-[#0a0a0a]">
                    <Crown size={9} className="text-black" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex items-baseline justify-between gap-3">
                  <p
                    className="min-w-0 flex-1 truncate text-xs font-semibold text-gray-200"
                    title={c.name}
                  >
                    {c.name}
                  </p>
                  <p className="shrink-0 text-xs font-bold tabular-nums text-gray-300">
                    {c.contribution}%
                  </p>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-white transition-all"
                    style={{
                      width: `${(c.contribution / maxContribution) * 100}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}