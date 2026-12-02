"use client";

import ActivityCard from "./ActivityCard";
import ContributorsCard from "./ContributorsCard";
import TopicsCard from "./TopicsCard";
import TimelineCard from "./TimelineCard";
import type { Connection, ConnectionEdge } from "@/lib/connectivity";

type Props = {
  nodes: Connection[];
  edges: ConnectionEdge[];
  loading: boolean;
};

export default function StatsSidebar({ nodes, edges, loading }: Props) {
  return (
    <aside className="scrollbar-hide hidden w-[360px] shrink-0 flex-col gap-4 overflow-y-auto border-r border-white/5 bg-[#0a0a0a] p-4 lg:flex xl:w-[380px]">
      <ActivityCard nodes={nodes} edges={edges} loading={loading} />
      <ContributorsCard nodes={nodes} loading={loading} />
      <TopicsCard nodes={nodes} loading={loading} />
      <TimelineCard nodes={nodes} edges={edges} loading={loading} />
    </aside>
  );
}