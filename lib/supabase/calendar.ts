import { createClient } from "@/lib/supabase/client";

/* ============================================================
   TYPES
   ============================================================ */
export type EventColor = "purple" | "blue" | "green" | "orange" | "pink";
export type EventCategory = "event" | "meeting" | "task";

export type CalendarEvent = {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  location: string | null;
  startAt: string; // ISO
  endAt: string;   // ISO
  allDay: boolean;
  color: EventColor;
  category: EventCategory;
  createdAt: string;
  updatedAt: string;
};

export type CalendarEventInput = {
  title: string;
  description?: string;
  location?: string;
  startAt: string; // ISO
  endAt: string;   // ISO
  allDay?: boolean;
  color?: EventColor;
  category?: EventCategory;
};

/* ============================================================
   MAPPER
   ============================================================ */
function mapEvent(row: any): CalendarEvent {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    description: row.description,
    location: row.location,
    startAt: row.start_at,
    endAt: row.end_at,
    allDay: row.all_day,
    color: row.color,
    category: row.category,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/* ============================================================
   LIST — event dalam range tanggal
   ============================================================ */
export async function getEventsInRange(
  rangeStart: Date,
  rangeEnd: Date
): Promise<CalendarEvent[]> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("calendar_events")
    .select("*")
    .gte("start_at", rangeStart.toISOString())
    .lte("start_at", rangeEnd.toISOString())
    .order("start_at", { ascending: true });

  if (error) throw error;
  return (data ?? []).map(mapEvent);
}

/* ============================================================
   LIST — semua event user (untuk count / preview)
   ============================================================ */
export async function getAllEvents(): Promise<CalendarEvent[]> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("calendar_events")
    .select("*")
    .order("start_at", { ascending: true });

  if (error) throw error;
  return (data ?? []).map(mapEvent);
}

/* ============================================================
   GET single
   ============================================================ */
export async function getEvent(id: string): Promise<CalendarEvent | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("calendar_events")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data ? mapEvent(data) : null;
}

/* ============================================================
   CREATE
   ============================================================ */
export async function createEvent(
  input: CalendarEventInput
): Promise<CalendarEvent> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Belum login");

  if (!input.title.trim()) throw new Error("Judul tidak boleh kosong");
  if (new Date(input.endAt) <= new Date(input.startAt)) {
    throw new Error("Waktu selesai harus setelah waktu mulai");
  }

  const { data, error } = await supabase
    .from("calendar_events")
    .insert({
      user_id: user.id,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      location: input.location?.trim() || null,
      start_at: input.startAt,
      end_at: input.endAt,
      all_day: input.allDay ?? false,
      color: input.color ?? "purple",
      category: input.category ?? "event",
    })
    .select("*")
    .single();

  if (error) throw error;
  return mapEvent(data);
}

/* ============================================================
   UPDATE
   ============================================================ */
export async function updateEvent(
  id: string,
  input: Partial<CalendarEventInput>
): Promise<CalendarEvent> {
  const supabase = createClient();

  const patch: Record<string, any> = {
    updated_at: new Date().toISOString(),
  };
  if (input.title !== undefined) patch.title = input.title.trim();
  if (input.description !== undefined)
    patch.description = input.description?.trim() || null;
  if (input.location !== undefined)
    patch.location = input.location?.trim() || null;
  if (input.startAt !== undefined) patch.start_at = input.startAt;
  if (input.endAt !== undefined) patch.end_at = input.endAt;
  if (input.allDay !== undefined) patch.all_day = input.allDay;
  if (input.color !== undefined) patch.color = input.color;
  if (input.category !== undefined) patch.category = input.category;

  const { data, error } = await supabase
    .from("calendar_events")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw error;
  return mapEvent(data);
}

/* ============================================================
   DELETE
   ============================================================ */
export async function deleteEvent(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("calendar_events")
    .delete()
    .eq("id", id);
  if (error) throw error;
}

/* ============================================================
   REALTIME — subscribe perubahan
   ============================================================ */
export function subscribeToEvents(
  userId: string,
  onChange: () => void
): () => void {
  const supabase = createClient();

  const channel = supabase
    .channel(`calendar_events:${userId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "calendar_events",
        filter: `user_id=eq.${userId}`,
      },
      () => onChange()
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
/* ============================================================
   FETCH community schedules untuk user (dari komunitas yang di-join)
   ============================================================ */
export async function getCommunitySchedulesInRange(
  rangeStart: Date,
  rangeEnd: Date
): Promise<CalendarEvent[]> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  // 1. Community yang di-join user
  const { data: memberships } = await supabase
    .from("community_members")
    .select("community_id")
    .eq("user_id", user.id);

  if (!memberships?.length) return [];
  const communityIds = memberships.map((m: any) => m.community_id);

  // 2. Schedules di range
  const { data } = await supabase
    .from("community_schedules")
    .select("*")
    .in("community_id", communityIds)
    .gte("start_at", rangeStart.toISOString())
    .lte("start_at", rangeEnd.toISOString())
    .order("start_at", { ascending: true });

  return (data ?? []).map((r: any) => ({
    id: `community-${r.id}`, // prefix biar tidak bentrok dengan ID calendar_events
    userId: user.id,
    title: r.title,
    description: r.description,
    location: r.location,
    startAt: r.start_at,
    endAt: r.end_at,
    allDay: false,
    color: "blue" as EventColor,
    category: "meeting" as EventCategory,
    createdAt: r.created_at,
    updatedAt: r.created_at,
  }));
}