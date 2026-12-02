"use client";

import { useState, useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

type Period = "Day" | "Week" | "Month" | "Year";
const PERIODS: Period[] = ["Day", "Week", "Month", "Year"];

export type ActivityRecord = {
  date: string;
  type: "catatan" | "jurnal";
};

type Props = {
  records: ActivityRecord[];
  loading: boolean;
};

type Bucket = {
  label: string;
  catatan: number;
  jurnal: number;
  start: Date;
  end: Date;
};

const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function startOfWeek(d: Date): Date {
  const x = startOfDay(d);
  const day = x.getDay();
  const diff = day === 0 ? 6 : day - 1;
  x.setDate(x.getDate() - diff);
  return x;
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function startOfYear(d: Date): Date {
  return new Date(d.getFullYear(), 0, 1);
}

function aggregateByPeriod(records: ActivityRecord[], period: Period): Bucket[] {
  const now = new Date();
  const buckets: Bucket[] = [];

  if (period === "Day") {
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let day = 1; day <= daysInMonth; day++) {
      const start = new Date(year, month, day, 0, 0, 0, 0);
      const end = new Date(year, month, day + 1, 0, 0, 0, 0);
      buckets.push({ label: `${day}`, catatan: 0, jurnal: 0, start, end });
    }
  } else if (period === "Week") {
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    let weekNum = 1;
    let dayCursor = 1;

    while (dayCursor <= daysInMonth) {
      const start = new Date(year, month, dayCursor, 0, 0, 0, 0);
      const endDay = Math.min(dayCursor + 7, daysInMonth + 1);
      const end = new Date(year, month, endDay, 0, 0, 0, 0);
      buckets.push({ label: `W${weekNum}`, catatan: 0, jurnal: 0, start, end });
      weekNum++;
      dayCursor += 7;
    }
  } else if (period === "Month") {
    const year = now.getFullYear();
    for (let month = 0; month < 12; month++) {
      const start = new Date(year, month, 1, 0, 0, 0, 0);
      const end = new Date(year, month + 1, 1, 0, 0, 0, 0);
      buckets.push({ label: MONTHS_SHORT[month], catatan: 0, jurnal: 0, start, end });
    }
  } else if (period === "Year") {
    const currentYear = now.getFullYear();
    const years = 5;
    for (let i = years - 1; i >= 0; i--) {
      const year = currentYear - i;
      const start = new Date(year, 0, 1, 0, 0, 0, 0);
      const end = new Date(year + 1, 0, 1, 0, 0, 0, 0);
      buckets.push({ label: `${year}`, catatan: 0, jurnal: 0, start, end });
    }
  }

  records.forEach((rec) => {
    const recDate = new Date(rec.date);
    if (isNaN(recDate.getTime())) return;
    for (const bucket of buckets) {
      if (recDate >= bucket.start && recDate < bucket.end) {
        if (rec.type === "catatan") bucket.catatan += 1;
        else bucket.jurnal += 1;
        break;
      }
    }
  });

  return buckets;
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-white/20 bg-[#1C1F26]/90 px-3 py-2.5 shadow-xl backdrop-blur-md">
      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
        {label}
      </p>
      <div className="flex flex-col gap-1">
        {payload.map((entry: any) => (
          <div key={entry.dataKey} className="flex items-center gap-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{
                background: entry.dataKey === "catatan" ? "#ffffff" : "#9ca3af",
              }}
            />
            <span className="text-[11px] text-gray-300">
              {entry.dataKey === "catatan" ? "Catatan" : "Jurnal"}:
            </span>
            <span className="text-[11px] font-semibold text-white">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ActivityChart({ records, loading }: Props) {
  const [period, setPeriod] = useState<Period>("Month");

  const chartData = useMemo(
    () => aggregateByPeriod(records, period),
    [records, period]
  );

  const maxValue = useMemo(() => {
    const allValues = chartData.flatMap((d) => [d.catatan, d.jurnal]);
    const max = Math.max(...allValues, 5);
    return Math.ceil(max / 5) * 5 + 5;
  }, [chartData]);

  return (
    <div className="flex h-full min-h-[320px] flex-col overflow-hidden rounded-2xl border border-white/20 bg-black/30 p-5 shadow-lg backdrop-blur-md sm:min-h-[360px] sm:p-6">
      {/* HEADER */}
      <div className="mb-4 flex shrink-0 items-start justify-between gap-4">
        <div className="flex items-center gap-5">
          {PERIODS.map((p) => {
            const active = period === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`text-[11px] font-medium transition-colors sm:text-xs ${
                  active
                    ? "font-bold text-white"
                    : "text-gray-400 hover:text-gray-200"
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="h-[2px] w-5 rounded-full bg-white" />
            <span className="text-[11px] font-medium text-gray-300">Catatan</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="h-[2px] w-5 rounded-full"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(to right, #9ca3af 0 4px, transparent 4px 7px)",
              }}
            />
            <span className="text-[11px] font-medium text-gray-300">Jurnal</span>
          </div>
        </div>
      </div>

      {/* CHART */}
      <div className="min-h-[200px] flex-1">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <span className="text-[11px] text-gray-400">Memuat data...</span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.1)"
                vertical={false}
              />

              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#9ca3af" }}
                interval={period === "Day" ? 4 : period === "Week" ? 1 : 0}
                padding={{ left: 10, right: 10 }}
                dy={8}
              />

              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#9ca3af" }}
                domain={[0, maxValue]}
                tickCount={7}
                width={40}
                allowDecimals={false}
              />

              <Tooltip
                content={<CustomTooltip />}
                cursor={{ stroke: "rgba(255,255,255,0.2)", strokeWidth: 1 }}
              />

              {/* Garis Jurnal (Putus-putus abu-abu) */}
              <Line
                type="monotone"
                dataKey="jurnal"
                stroke="#9ca3af"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                activeDot={{
                  r: 4,
                  fill: "#9ca3af",
                  stroke: "#1C1F26",
                  strokeWidth: 2,
                }}
                isAnimationActive={false}
              />

              {/* Garis Catatan (Solid putih) */}
              <Line
                type="monotone"
                dataKey="catatan"
                stroke="#ffffff"
                strokeWidth={2.5}
                dot={{
                  r: 3,
                  fill: "#1C1F26",
                  stroke: "#ffffff",
                  strokeWidth: 2,
                }}
                activeDot={{
                  r: 5,
                  fill: "#1C1F26",
                  stroke: "#ffffff",
                  strokeWidth: 2.5,
                }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}