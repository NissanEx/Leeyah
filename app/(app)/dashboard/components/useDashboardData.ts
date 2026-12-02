"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getConnectionGraph } from "@/lib/connectivity";
import { searchJournals, type Journal as ApiJournal } from "@/lib/api";
import { getRecentNotes, type RecentNote } from "@/lib/recentNotes";
import { useUser } from "@/lib/hooks/useUser";

/* ============================================================
   TYPES
   ============================================================ */
export type DashboardStats = {
  jurnalDibaca: number;
  notebookCount: number;
  referensiDisimpan: number;
  connectionsCount: number;
};

export type ActivityPoint = {
  month: string;
  jurnal: number;
  catatan: number;
};

/* ✅ BARU — raw record untuk chart */
export type ActivityRecord = {
  date: string;
  type: "catatan" | "jurnal";
};

export type RecentItem = {
  id: string;
  title: string;
  date: string;
  size: string;
  type: "Jurnal" | "Notebook";
  status: "Selesai" | "Dibaca" | "Draft";
};

export type DashboardData = {
  stats: DashboardStats;
  activity: ActivityPoint[];
  activityRecords: ActivityRecord[];   /* ✅ BARU */
  topJournals: ApiJournal[];
  recentActivity: RecentItem[];
  recentNotes: RecentNote[];
  loading: boolean;
};

/* ============================================================
   HOOK
   ============================================================ */
export function useDashboardData(): DashboardData {
  const { user } = useUser();

  const [stats, setStats] = useState<DashboardStats>({
    jurnalDibaca: 0,
    notebookCount: 0,
    referensiDisimpan: 0,
    connectionsCount: 0,
  });

  const [activity, setActivity] = useState<ActivityPoint[]>([]);
  const [activityRecords, setActivityRecords] = useState<ActivityRecord[]>([]);
  const [topJournals, setTopJournals] = useState<ApiJournal[]>([]);
  const [recentActivity, setRecentActivity] = useState<RecentItem[]>([]);
  const [recentNotes, setRecentNotes] = useState<RecentNote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const load = async () => {
      setLoading(true);
      const supabase = createClient();

      /* ============================================================
         1. NOTEBOOKS dari notebook_notes
         ============================================================ */
      let notebookCount = 0;
      let notebookList: any[] = [];
      try {
        const { data, count } = await supabase
          .from("notebook_notes")
          .select("id, title, content, created_at, updated_at, color", {
            count: "exact",
          })
          .eq("user_id", user.id)
          .is("deleted_at", null)
          .order("updated_at", { ascending: false });

        notebookCount = count ?? 0;
        notebookList = data ?? [];
      } catch (err) {
        console.error("[Dashboard] notebooks:", err);
      }

      /* ============================================================
         2. CONNECTIONS
         ============================================================ */
      let connectionsCount = 0;
      try {
        const graph = await getConnectionGraph();
        connectionsCount = graph.edges.filter(
          (e) => e.status === "accepted"
        ).length;
      } catch (err) {
        console.error("[Dashboard] connections:", err);
      }

      /* ============================================================
         3. REFERENSI DISIMPAN dari localStorage
         ============================================================ */
      let referensiDisimpan = 0;
      let savedRefsDetails: Record<string, any> = {};
      try {
        const saved = localStorage.getItem("saved_refs");
        referensiDisimpan = saved ? JSON.parse(saved).length : 0;

        const detailsRaw = localStorage.getItem("saved_refs_details");
        if (detailsRaw) {
          savedRefsDetails = JSON.parse(detailsRaw);
        }
      } catch {}

      /* ============================================================
         4. ✅ ACTIVITY RECORDS — raw data untuk chart
         ============================================================ */
      const records: ActivityRecord[] = [];

      /* --- 4a. Catatan dari notebook_notes.created_at --- */
      notebookList.forEach((n) => {
        if (n.created_at) {
          records.push({ date: n.created_at, type: "catatan" });
        }
      });

      /* --- 4b. Jurnal dari saved_refs_details (localStorage) --- */
      Object.values(savedRefsDetails).forEach((j: any) => {
        if (j?.saved_at) {
          records.push({ date: j.saved_at, type: "jurnal" });
        } else if (j?.openedAt) {
          records.push({
            date: new Date(j.openedAt).toISOString(),
            type: "jurnal",
          });
        }
      });

      setActivityRecords(records);

      /* ============================================================
         5. ACTIVITY CHART — agregasi bulanan (backward compat)
         ============================================================ */
      const months = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
      ];
      const activityMap: Record<string, { jurnal: number; catatan: number }> =
        {};
      months.forEach((m) => (activityMap[m] = { jurnal: 0, catatan: 0 }));

      records.forEach((rec) => {
        const d = new Date(rec.date);
        if (isNaN(d.getTime())) return;
        const m = months[d.getMonth()];
        if (!activityMap[m]) return;
        if (rec.type === "catatan") activityMap[m].catatan += 1;
        else activityMap[m].jurnal += 1;
      });

      const activityData: ActivityPoint[] = months.map((m) => ({
        month: m,
        jurnal: activityMap[m].jurnal,
        catatan: activityMap[m].catatan,
      }));

      /* ============================================================
         6. TOP JOURNALS dari Crossref
         ============================================================ */
      let topJournalsData: ApiJournal[] = [];
      try {
        const res = await searchJournals("media sosial", "crossref", 3);
        topJournalsData = res.items.slice(0, 3);
      } catch (err) {
        console.error("[Dashboard] top journals:", err);
      }

      /* ============================================================
         7. RECENT ACTIVITY
         ============================================================ */
      const recent: RecentItem[] = notebookList.slice(0, 5).map((n) => ({
        id: n.id,
        title: n.title || "Tanpa judul",
        date: new Date(n.updated_at || n.created_at).toLocaleString("id-ID", {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
        size: "Notebook",
        type: "Notebook",
        status: "Draft",
      }));

      /* ============================================================
         8. RECENT NOTES untuk ProfileCard
         ============================================================ */
      const recentNotesData: RecentNote[] = notebookList.slice(0, 3).map((n) => ({
        id: n.id,
        title: n.title || "Tanpa judul",
        color: n.color || "blue",
        openedAt: Date.now(),
      }));

      if (recentNotesData.length === 0) {
        const localNotes = getRecentNotes();
        if (Array.isArray(localNotes)) {
          setRecentNotes(localNotes.slice(0, 3));
        }
      } else {
        setRecentNotes(recentNotesData);
      }

      /* ============================================================
         SET ALL STATE
         ============================================================ */
      setStats({
        jurnalDibaca: referensiDisimpan,
        notebookCount,
        referensiDisimpan,
        connectionsCount,
      });
      setActivity(activityData);
      setTopJournals(topJournalsData);
      setRecentActivity(recent);
      setLoading(false);
    };

    load();
  }, [user]);

  return {
    stats,
    activity,
    activityRecords,   /* ✅ BARU */
    topJournals,
    recentActivity,
    recentNotes,
    loading,
  };
}