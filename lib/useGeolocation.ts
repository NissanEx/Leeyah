"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type UserLocation = {
  lat: number;
  lng: number;
  city?: string;
  country?: string;
};

export function useGeolocation(saveToProfile = true) {
  const [location, setLocation] = useState<UserLocation | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [permission, setPermission] = useState<"granted" | "denied" | "prompt">(
    "prompt"
  );

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setError("Geolocation tidak didukung");
      setLoading(false);
      return;
    }

    let cancelled = false;

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        if (cancelled) return;

        const loc: UserLocation = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };

        console.log("[GPS] ✓ Success:", loc.lat, loc.lng);

        setLocation(loc);
        setPermission("granted");
        setLoading(false);

        if (saveToProfile) {
          try {
            console.log("[GPS] Saving to Supabase...");
            const supabase = createClient();

            const {
              data: { user },
              error: authError,
            } = await supabase.auth.getUser();

            console.log("[GPS] User:", user?.id ?? "NULL", "authError:", authError);

            if (!user) return;

            /* UPSERT — insert kalau belum ada, update kalau sudah ada */
            const { data, error: upsertError } = await supabase
              .from("profiles")
              .upsert(
                {
                  id: user.id,
                  latitude: loc.lat,
                  longitude: loc.lng,
                  location_updated_at: new Date().toISOString(),
                },
                { onConflict: "id" }
              )
              .select();

            console.log("[GPS] upsert data:", data);
            console.log("[GPS] upsert error:", upsertError);
          } catch (e) {
            console.error("[GPS] Save exception:", e);
          }
        }
      },
      (err) => {
        if (cancelled) return;
        console.warn("[GPS] ✗ Error:", err.message, "code:", err.code);
        setError(err.message);
        setPermission("denied");
        setLoading(false);
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 5 * 60 * 1000,
      }
    );

    return () => {
      cancelled = true;
    };
  }, [saveToProfile]);

  return { location, error, loading, permission };
}