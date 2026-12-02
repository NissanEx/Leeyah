"use client";

import { useCallback, useEffect, useState } from "react";
import CodeViewerPanel from "./components/CodeViewerPanel";
import NetworkGraph from "./components/NetworkGraph";
import ConnectionsPanel from "./components/ConnectionsPanel";
import ActiveConnectionsPanel from "./components/ActiveConnectionsPanel";
import ActivityCard from "./components/ActivityCard";
import ContributorsCard from "./components/ContributorsCard";
import TopicsCard from "./components/TopicsCard";
import TimelineCard from "./components/TimelineCard";
import { getConnectionGraph, deleteConnection, type Connection, type ConnectionEdge } from "@/lib/connectivity";

export default function ResearchRoomPage() {
  const [nodes, setNodes] = useState<Connection[]>([]);
  const [edges, setEdges] = useState<ConnectionEdge[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [showDiscussion, setShowDiscussion] = useState(false);
  const [showActiveConnections, setShowActiveConnections] = useState(false);
  const [discussionRefreshKey, setDiscussionRefreshKey] = useState(0);

  const fetchData = useCallback(async (opts?: { preserveOrphans?: boolean }) => {
      setLoading(true);
      try {
        const graph = await getConnectionGraph();
        setNodes((prev) => {
          if (!opts?.preserveOrphans) return graph.nodes;
          const newIds = new Set(graph.nodes.map((n) => n.id));
          const orphans = prev.filter((n) => !newIds.has(n.id));
          return [...graph.nodes, ...orphans];
        });
        setEdges(graph.edges);
        setCurrentUserId(graph.currentUserId);
      } catch (err) {
        console.error("[RuangRiset] fetch error:", err);
      } finally {
        setLoading(false);
      }
    }, []
  );

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleChange = useCallback(() => {
    fetchData({ preserveOrphans: true });
    setDiscussionRefreshKey((k) => k + 1);
  }, [fetchData]);

  const handleDisconnect = useCallback(async (edgeId: string) => {
      try { await deleteConnection(edgeId); handleChange(); } 
      catch (err) { throw err; }
    }, [handleChange]
  );

  const statsContent = (
    <div className="flex flex-col gap-4 pb-10">
      <div className="rounded-3xl border border-white/10 bg-[#1C1F26]/80 p-1 shadow-lg backdrop-blur-md">
        <ActivityCard nodes={nodes} edges={edges} loading={loading} />
      </div>
      <div className="rounded-3xl border border-white/10 bg-[#1C1F26]/80 p-1 shadow-lg backdrop-blur-md">
        <ContributorsCard nodes={nodes} loading={loading} />
      </div>
      <div className="rounded-3xl border border-white/10 bg-[#1C1F26]/80 p-1 shadow-lg backdrop-blur-md">
        <TopicsCard nodes={nodes} loading={loading} />
      </div>
      <div className="rounded-3xl border border-white/10 bg-[#1C1F26]/80 p-1 shadow-lg backdrop-blur-md">
        <TimelineCard nodes={nodes} edges={edges} loading={loading} />
      </div>
    </div>
  );

  return (
    <div className="relative flex h-full w-full flex-col bg-transparent text-gray-100 overflow-hidden">
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        
        {/* SIDEBAR KIRI (Statistik) */}
        <div className="hidden lg:flex w-[340px] shrink-0 flex-col overflow-y-auto p-4 pt-6 [scrollbar-width:none]">
          {statsContent}
        </div>

        {/* AREA TENGAH & KANAN (Flex Row) */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          
          <main className="relative min-h-0 min-w-0 flex-1 p-4 lg:pl-0">
            <div className="relative h-full w-full rounded-3xl border border-white/20 bg-black/40 shadow-2xl backdrop-blur-sm overflow-hidden">
              {/* 👇 KIRIM PROPS UNTUK SEARCH KE NETWORK GRAPH */}
              <NetworkGraph
                nodes={nodes}
                edges={edges}
                currentUserId={currentUserId}
                onRefresh={handleChange}
                onRefreshAfterDisconnect={handleChange}
                onNodeRemoved={(id) => setNodes(prev => prev.filter(n => n.id !== id))}
                onOpenDiscussion={() => setShowDiscussion(true)}
                onOpenConnections={() => setShowActiveConnections(true)}
                onRefreshClick={handleChange}
                onSearchSent={handleChange} 
                searchRefreshKey={discussionRefreshKey}
              />
            </div>
          </main>

          {/* PANEL CHAT (Mendorong Graph, bukan menutupi) */}
          <div 
            className={`relative h-full shrink-0 transition-all duration-300 ease-in-out ${
              showDiscussion ? "w-full md:w-[400px] py-4 pr-4" : "w-0 overflow-hidden py-4"
            }`}
          >
            <ConnectionsPanel 
              isOpen={showDiscussion} 
              onClose={() => setShowDiscussion(false)} 
              currentUserId={currentUserId} 
              refreshKey={discussionRefreshKey} 
            />
          </div>

        </div>
      </div>

      {showActiveConnections && (
        <ActiveConnectionsPanel 
          nodes={nodes} 
          edges={edges} 
          currentUserId={currentUserId} 
          open={showActiveConnections} 
          onClose={() => setShowActiveConnections(false)} 
          onDelete={handleDisconnect} 
        />
      )}
      
      <CodeViewerPanel />
    </div>
  );
}