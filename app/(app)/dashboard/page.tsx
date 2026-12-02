"use client";

import StatCards from "./components/StatCards";
import ActivityChart from "./components/ActivityChart";
import TopTopics from "./components/TopTopics";
import RecentActivityTable from "./components/RecentActivityTable";
import ProfileCard from "./components/ProfileCard";
import { useDashboardData } from "./components/useDashboardData";

/* ============================================================
   PAGE — Compact Dark Transparent Theme
   ============================================================ */
export default function DashboardPage() {
  const data = useDashboardData();

  return (
    <div className="h-full w-full bg-transparent">
      {/* Padding dikurangi sedikit agar lebih compact */}
      <div className="mx-auto flex h-full w-full max-w-screen-2xl flex-col px-3 pt-3 pb-20 sm:px-5 sm:pt-4 sm:pb-20 lg:px-6 lg:py-5 lg:pb-5">
        <div className="flex flex-1 flex-col gap-3 sm:gap-4 lg:grid lg:min-h-0 lg:grid-cols-12 lg:gap-4">
          
          {/* ============================================================
              KOLOM KIRI
             ============================================================ */}
          <div className="order-2 flex flex-col gap-3 sm:gap-4 lg:order-none lg:col-span-7 lg:min-h-0">
            
            {/* StatCards sekarang menjadi elemen paling atas */}
            <div className="shrink-0">
              <StatCards stats={data.stats} loading={data.loading} />
            </div>

            {/* Grafik Aktivitas */}
            <div className="min-h-0 flex-1">
              <ActivityChart
                records={data.activityRecords}
                loading={data.loading}
              />
            </div>

            {/* Tabel Aktivitas Terakhir */}
            <div className="shrink-0 lg:max-h-[220px]">
              <RecentActivityTable
                items={data.recentActivity}
                loading={data.loading}
              />
            </div>
          </div>

          {/* ============================================================
              KOLOM KANAN
             ============================================================ */}
          <div className="order-3 flex flex-col gap-3 sm:gap-4 lg:order-none lg:col-span-5 lg:min-h-0">
            
            {/* Kartu Profil */}
            <div className="shrink-0">
              <ProfileCard
                stats={data.stats}
                recentNotes={data.recentNotes}
                loading={data.loading}
              />
            </div>

            {/* Topik Populer */}
            <div className="min-h-0 flex-1">
              <TopTopics
                journals={data.topJournals}
                loading={data.loading}
              />
            </div>
            
          </div>
          
        </div>
      </div>
    </div>
  );
}