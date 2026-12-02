"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  Plus,
  ChevronDown,
  Loader2,
  Trash2,
  X,
  AlertCircle,
} from "lucide-react";
import {
  createEvent,
  deleteEvent,
  getEventsInRange,
  subscribeToEvents,
  updateEvent,
  type CalendarEvent,
  type EventCategory,
  type EventColor,
} from "@/lib/supabase/calendar";
import { createClient } from "@/lib/supabase/client";

/* ============================================================
   CONSTANTS
   ============================================================ */
const HOUR_START = 8;
const HOUR_END = 22;
const HOUR_HEIGHT = 64;

const DAY_LABELS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

const AVATARS = [
  { initials: "AL", className: "bg-blue-500" },
  { initials: "DT", className: "bg-pink-500" },
  { initials: "RM", className: "bg-emerald-500" },
];

type Tab = "all" | "events" | "meetings" | "tasks";
type View = "day" | "week" | "month";

const COLOR_STYLES: Record<
  EventColor,
  { chip: string; body: string; text: string; border: string }
> = {
  purple: {
    chip: "bg-purple-500/25 text-purple-200",
    body: "bg-purple-500/10 hover:bg-purple-500/15",
    text: "text-purple-100",
    border: "border-purple-400/60",
  },
  blue: {
    chip: "bg-blue-500/25 text-blue-200",
    body: "bg-blue-500/10 hover:bg-blue-500/15",
    text: "text-blue-100",
    border: "border-blue-400/60",
  },
  green: {
    chip: "bg-emerald-500/25 text-emerald-200",
    body: "bg-emerald-500/10 hover:bg-emerald-500/15",
    text: "text-emerald-100",
    border: "border-emerald-400/60",
  },
  orange: {
    chip: "bg-orange-500/25 text-orange-200",
    body: "bg-orange-500/10 hover:bg-orange-500/15",
    text: "text-orange-100",
    border: "border-orange-400/60",
  },
  pink: {
    chip: "bg-pink-500/25 text-pink-200",
    body: "bg-pink-500/10 hover:bg-pink-500/15",
    text: "text-pink-100",
    border: "border-pink-400/60",
  },
};

/* ============================================================
   HELPERS
   ============================================================ */
function startOfWeek(d: Date): Date {
  const x = new Date(d);
  const day = x.getDay(); // 0 Sun, 1 Mon...
  const diff = day === 0 ? -6 : 1 - day; // geser ke Monday
  x.setDate(x.getDate() + diff);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfWeek(d: Date): Date {
  const x = startOfWeek(d);
  x.setDate(x.getDate() + 7);
  x.setMilliseconds(-1);
  return x;
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatTime(d: Date): string {
  const h = d.getHours();
  const m = d.getMinutes();
  const period = h >= 12 ? "PM" : "AM";
  const hour = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${hour}:${m.toString().padStart(2, "0")} ${period}`;
}

function formatHourLabel(h: number): string {
  const period = h >= 12 ? "PM" : "AM";
  const hour = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${hour} ${period}`;
}

function minutesOffset(d: Date, baseHour: number) {
  const h = d.getHours();
  const m = d.getMinutes();
  return (h - baseHour) * HOUR_HEIGHT + m * (HOUR_HEIGHT / 60);
}

function toLocalInputValue(d: Date): string {
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
    d.getDate()
  )}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/* ============================================================
   PAGE
   ============================================================ */
export default function CalendarPage() {
  const [activeTab, setActiveTab] = useState<Tab>("all");
  const [view, setView] = useState<View>("week");
  const [anchorDate, setAnchorDate] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  /* Modal state */
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [defaultStart, setDefaultStart] = useState<Date | null>(null);

  /* User id untuk realtime */
  const [userId, setUserId] = useState<string | null>(null);

  /* Ambil user id sekali */
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUserId(data.user?.id ?? null);
    });
  }, []);

  /* Range minggu aktif */
  const weekStart = useMemo(() => startOfWeek(anchorDate), [anchorDate]);
  const weekEnd = useMemo(() => endOfWeek(anchorDate), [anchorDate]);
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  );

  /* Fetch events */
  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getEventsInRange(weekStart, weekEnd);
      setEvents(data);
    } catch (err: any) {
      setError(err?.message || "Gagal memuat events");
    } finally {
      setLoading(false);
    }
  }, [weekStart, weekEnd]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  /* Realtime subscription */
  useEffect(() => {
    if (!userId) return;
    const unsubscribe = subscribeToEvents(userId, () => {
      loadEvents();
    });
    return unsubscribe;
  }, [userId, loadEvents]);

  /* Filter + search */
  const visibleEvents = useMemo(() => {
    let filtered = events;

    if (activeTab !== "all") {
      const map: Record<Exclude<Tab, "all">, EventCategory> = {
        events: "event",
        meetings: "meeting",
        tasks: "task",
      };
      filtered = filtered.filter((e) => e.category === map[activeTab]);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.description?.toLowerCase().includes(q) ||
          e.location?.toLowerCase().includes(q)
      );
    }

    return filtered;
  }, [events, activeTab, searchQuery]);

  /* Group by day index (0-6) */
  const eventsByDay = useMemo(() => {
    const grouped: CalendarEvent[][] = Array.from({ length: 7 }, () => []);
    for (const e of visibleEvents) {
      const d = new Date(e.startAt);
      const idx = weekDays.findIndex((wd) => isSameDay(wd, d));
      if (idx >= 0) grouped[idx].push(e);
    }
    return grouped;
  }, [visibleEvents, weekDays]);

  /* Navigation */
  const goPrev = () => setAnchorDate((d) => addDays(d, -7));
  const goNext = () => setAnchorDate((d) => addDays(d, 7));
  const goToday = () => setAnchorDate(new Date());

  /* Modal handlers */
  const openCreateModal = (start?: Date) => {
    setEditingEvent(null);
    setDefaultStart(start ?? null);
    setModalOpen(true);
  };

  const openEditModal = (event: CalendarEvent) => {
    setEditingEvent(event);
    setDefaultStart(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingEvent(null);
    setDefaultStart(null);
  };

  const handleSave = async (input: any) => {
    if (editingEvent) {
      await updateEvent(editingEvent.id, input);
    } else {
      await createEvent(input);
    }
    await loadEvents();
    closeModal();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus event ini?")) return;
    await deleteEvent(id);
    await loadEvents();
    closeModal();
  };

  /* Format range label */
  const rangeLabel = useMemo(() => {
    const start = weekStart;
    const end = addDays(weekStart, 6);
    const opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };
    return `${start.toLocaleDateString("en-GB", opts)} – ${end.toLocaleDateString(
      "en-GB",
      opts
    )} ${end.getFullYear()}`;
  }, [weekStart]);

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#0a0a0a] text-white">
      {/* ============================================================
          HEADER
          ============================================================ */}
      <header className="shrink-0 border-b border-white/5 px-6 py-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
            <p className="mt-0.5 text-[12px] text-gray-500">
              Stay Organized and Track with Your Personalized Calendar
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex -space-x-2">
              {AVATARS.map((a) => (
                <span
                  key={a.initials}
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-semibold text-white ring-2 ring-[#0a0a0a] ${a.className}`}
                >
                  {a.initials}
                </span>
              ))}
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-[10px] font-medium text-gray-300 ring-2 ring-[#0a0a0a]">
                +20
              </span>
            </div>
            <button className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[12px] font-medium text-gray-200 transition-colors hover:border-white/20 hover:bg-white/[0.06]">
              Invite
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1">
            {(
              [
                { id: "all", label: "All Scheduled" },
                { id: "events", label: "Events" },
                { id: "meetings", label: "Meetings" },
                { id: "tasks", label: "Task Reminders" },
              ] as const
            ).map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`rounded-lg px-3 py-1.5 text-[12px] font-medium transition-colors ${
                    active
                      ? "bg-white/[0.06] text-white"
                      : "text-gray-500 hover:bg-white/[0.03] hover:text-gray-300"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="flex h-8 w-56 items-center gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-3">
              <Search size={13} className="text-gray-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search..."
                className="flex-1 bg-transparent text-[12px] text-white placeholder-gray-500 outline-none"
              />
            </div>
            <button className="flex h-8 items-center gap-1.5 rounded-lg border border-white/5 bg-white/[0.02] px-3 text-[12px] font-medium text-gray-400 transition-colors hover:bg-white/[0.05] hover:text-white">
              <SlidersHorizontal size={12} />
              Filter
            </button>
            <button
              onClick={() => openCreateModal()}
              className="flex h-8 items-center gap-1.5 rounded-lg bg-white px-3 text-[12px] font-semibold text-black transition-colors hover:bg-gray-200"
            >
              <Plus size={13} strokeWidth={2.6} />
              New
            </button>
          </div>
        </div>
      </header>

      {/* ============================================================
          DATE NAVIGATION
          ============================================================ */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/5 px-6 py-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <button
              onClick={goPrev}
              className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              onClick={goNext}
              className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ChevronRight size={15} />
            </button>
          </div>
          <h2 className="text-[15px] font-semibold tracking-tight">
            {weekStart.toLocaleDateString("en-GB", {
              month: "long",
              year: "numeric",
            })}
          </h2>
          <button
            onClick={goToday}
            className="rounded-md border border-white/5 bg-white/[0.02] px-2.5 py-1 text-[11px] font-medium text-gray-400 transition-colors hover:bg-white/[0.05] hover:text-white"
          >
            Today
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-white/5 bg-white/[0.02] p-0.5">
            {(["day", "week", "month"] as const).map((v) => {
              const active = view === v;
              return (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`rounded-md px-3 py-1 text-[11px] font-medium capitalize transition-colors ${
                    active
                      ? "bg-white text-black"
                      : "text-gray-500 hover:text-gray-300"
                  }`}
                >
                  {v}
                </button>
              );
            })}
          </div>

          <button className="flex items-center gap-1.5 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-1.5 text-[11px] font-medium text-gray-300 transition-colors hover:bg-white/[0.05]">
            {rangeLabel}
            <ChevronDown size={12} className="text-gray-500" />
          </button>
        </div>
      </div>

      {/* ============================================================
          ERROR / LOADING
          ============================================================ */}
      {error && (
        <div className="flex shrink-0 items-center gap-2 border-b border-red-500/20 bg-red-500/10 px-6 py-2 text-[12px] text-red-300">
          <AlertCircle size={13} />
          {error}
        </div>
      )}

      {/* ============================================================
          WEEK VIEW
          ============================================================ */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Day header */}
        <div className="grid shrink-0 grid-cols-[64px_repeat(7,minmax(0,1fr))] border-b border-white/5 bg-[#0a0a0a]">
          <div />
          {weekDays.map((d, i) => {
            const active = isSameDay(d, new Date());
            return (
              <div
                key={i}
                className="flex items-center justify-center gap-2 px-2 py-3"
              >
                <span
                  className={`text-[10px] font-semibold uppercase tracking-wider ${
                    active ? "text-gray-300" : "text-gray-500"
                  }`}
                >
                  {DAY_LABELS[i]}
                </span>
                <span
                  className={`flex h-7 min-w-[28px] items-center justify-center rounded-md px-2 text-[13px] font-semibold ${
                    active ? "bg-white/10 text-white" : "text-gray-400"
                  }`}
                >
                  {d.getDate()}
                </span>
              </div>
            );
          })}
        </div>

        {/* Grid */}
        <div className="relative min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]">
          {loading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#0a0a0a]/60 backdrop-blur-sm">
              <Loader2 size={20} className="animate-spin text-gray-400" />
            </div>
          )}

          <div className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))]">
            {/* Time gutter */}
            <div className="border-r border-white/5">
              {Array.from({ length: HOUR_END - HOUR_START }).map((_, i) => (
                <div key={i} className="relative h-16">
                  <span className="absolute right-3 top-1 text-[10px] font-medium tabular-nums text-gray-600">
                    {formatHourLabel(HOUR_START + i)}
                  </span>
                </div>
              ))}
            </div>

            {/* Day columns */}
            {weekDays.map((d, i) => (
              <DayColumn
                key={i}
                date={d}
                events={eventsByDay[i]}
                onEventClick={openEditModal}
                onSlotClick={(start) => openCreateModal(start)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* ============================================================
          MODAL
          ============================================================ */}
      {modalOpen && (
        <EventModal
          event={editingEvent}
          defaultStart={defaultStart}
          onClose={closeModal}
          onSave={handleSave}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}

/* ============================================================
   DAY COLUMN
   ============================================================ */
function DayColumn({
  date,
  events,
  onEventClick,
  onSlotClick,
}: {
  date: Date;
  events: CalendarEvent[];
  onEventClick: (e: CalendarEvent) => void;
  onSlotClick: (start: Date) => void;
}) {
  const hours = Array.from({ length: HOUR_END - HOUR_START });

  const handleSlotClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const totalMinutes = (y / HOUR_HEIGHT) * 60;
    const hour = HOUR_START + Math.floor(totalMinutes / 60);
    const minute = Math.floor((totalMinutes % 60) / 15) * 15;
    const start = new Date(date);
    start.setHours(hour, minute, 0, 0);
    onSlotClick(start);
  };

  return (
    <div className="relative border-r border-white/5 last:border-r-0">
      {/* Clickable hour slots */}
      {hours.map((_, i) => (
        <div
          key={i}
          onClick={handleSlotClick}
          className="h-16 cursor-pointer border-b border-white/5 transition-colors hover:bg-white/[0.02]"
        />
      ))}

      {/* Events */}
      {events.map((e) => {
        const start = new Date(e.startAt);
        const end = new Date(e.endAt);
        const top = minutesOffset(start, HOUR_START);
        const height = minutesOffset(end, HOUR_START) - top;
        const colors = COLOR_STYLES[e.color];

        return (
          <div
            key={e.id}
            onClick={(ev) => {
              ev.stopPropagation();
              onEventClick(e);
            }}
            className="absolute left-1 right-1 cursor-pointer"
            style={{ top: top + 2, height: Math.max(height - 4, 24) }}
          >
            <div
              className={`flex h-full flex-col overflow-hidden rounded-md border-l-2 px-2 py-1.5 transition-colors ${colors.body} ${colors.border}`}
            >
              <span
                className={`mb-1 inline-flex w-fit rounded px-1.5 py-0.5 text-[9px] font-semibold tabular-nums ${colors.chip}`}
              >
                {formatTime(start)} – {formatTime(end)}
              </span>
              <p
                className={`truncate text-[11px] font-medium leading-tight ${colors.text}`}
              >
                {e.title}
              </p>
              {e.location && (
                <p className="truncate text-[10px] text-gray-400">
                  {e.location}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================
   EVENT MODAL
   ============================================================ */
function EventModal({
  event,
  defaultStart,
  onClose,
  onSave,
  onDelete,
}: {
  event: CalendarEvent | null;
  defaultStart: Date | null;
  onClose: () => void;
  onSave: (input: any) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const isEdit = !!event;

  const initialStart = event
    ? new Date(event.startAt)
    : defaultStart ?? new Date();
  const initialEnd = event
    ? new Date(event.endAt)
    : new Date(initialStart.getTime() + 60 * 60 * 1000); // +1 jam

  const [title, setTitle] = useState(event?.title ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [location, setLocation] = useState(event?.location ?? "");
  const [startAt, setStartAt] = useState(toLocalInputValue(initialStart));
  const [endAt, setEndAt] = useState(toLocalInputValue(initialEnd));
  const [color, setColor] = useState<EventColor>(event?.color ?? "purple");
  const [category, setCategory] = useState<EventCategory>(
    event?.category ?? "event"
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Judul wajib diisi");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave({
        title: title.trim(),
        description: description.trim() || undefined,
        location: location.trim() || undefined,
        startAt: new Date(startAt).toISOString(),
        endAt: new Date(endAt).toISOString(),
        color,
        category,
      });
    } catch (err: any) {
      setError(err?.message || "Gagal menyimpan");
      setSaving(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-[#0f0f0f] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
          <h3 className="text-[15px] font-semibold">
            {isEdit ? "Edit Event" : "New Event"}
          </h3>
          <button
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X size={14} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="space-y-3 p-5">
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-[11px] text-red-300">
              <AlertCircle size={12} />
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-[11px] font-medium text-gray-400">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Meeting with team"
              autoFocus
              className="w-full rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-[13px] text-white placeholder-gray-600 outline-none transition-colors focus:border-white/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-gray-400">
                Start
              </label>
              <input
                type="datetime-local"
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
                className="w-full rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-[12px] text-white outline-none transition-colors focus:border-white/20"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-gray-400">
                End
              </label>
              <input
                type="datetime-local"
                value={endAt}
                onChange={(e) => setEndAt(e.target.value)}
                className="w-full rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-[12px] text-white outline-none transition-colors focus:border-white/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-gray-400">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Optional"
              className="w-full resize-none rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-[12px] text-white placeholder-gray-600 outline-none transition-colors focus:border-white/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-gray-400">
              Location
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-[12px] text-white placeholder-gray-600 outline-none transition-colors focus:border-white/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-gray-400">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="w-full rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-[12px] text-white outline-none transition-colors focus:border-white/20"
              >
                <option value="event">Event</option>
                <option value="meeting">Meeting</option>
                <option value="task">Task</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-gray-400">
                Color
              </label>
              <div className="flex h-[38px] items-center gap-2">
                {(["purple", "blue", "green", "orange", "pink"] as const).map(
                  (c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`h-6 w-6 rounded-full transition-all ${
                        {
                          purple: "bg-purple-500",
                          blue: "bg-blue-500",
                          green: "bg-emerald-500",
                          orange: "bg-orange-500",
                          pink: "bg-pink-500",
                        }[c]
                      } ${
                        color === c
                          ? "ring-2 ring-white ring-offset-2 ring-offset-[#0f0f0f]"
                          : "opacity-60 hover:opacity-100"
                      }`}
                    />
                  )
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 pt-2">
            {isEdit && (
              <button
                type="button"
                onClick={() => event && onDelete(event.id)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-500/20 bg-red-500/10 text-red-400 transition-colors hover:bg-red-500/20"
                title="Hapus"
              >
                <Trash2 size={14} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-white/5 bg-white/[0.02] py-2 text-[12px] font-medium text-gray-300 transition-colors hover:bg-white/[0.05]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-lg bg-white py-2 text-[12px] font-semibold text-black transition-colors hover:bg-gray-200 disabled:opacity-50"
            >
              {saving ? "Saving..." : isEdit ? "Save" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}