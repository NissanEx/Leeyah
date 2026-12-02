"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User as SupabaseUser } from "@supabase/supabase-js";

export type ProfileData = {
  full_name: string | null;
  display_name: string | null;
  phone: string | null;
  mobile: string | null;
  gender: "male" | "female" | "other" | null;
  birth_date: string | null;
  location: string | null;
  bio: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  institution: string | null;
  city: string | null;
  country: string | null;
};

export type UserInfo = {
  user: SupabaseUser | null;
  loading: boolean;
  profileLoading: boolean;
  name: string;
  firstName: string;
  initials: string;
  email: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  profile: ProfileData | null;
  refreshProfile: () => Promise<void>;
};

export function useUser(): UserInfo {
  const supabase = createClient();
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profile, setProfile] = useState<ProfileData | null>(null);

  /* AUTH */
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* PROFILE */
  const refreshProfile = useCallback(async () => {
    if (!user?.id) {
      setProfile(null);
      return;
    }

    setProfileLoading(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select(
          "full_name, display_name, phone, mobile, gender, birth_date, location, bio, avatar_url, cover_url, institution, city, country"
        )
        .eq("id", user.id)
        .maybeSingle();

      if (error) {
        console.error("[useUser] SELECT error:", error);
        setProfile(null);
        return;
      }

      console.log("[useUser] profile loaded:", data);
      setProfile((data as ProfileData) || null);
    } catch (err) {
      console.error("[useUser] exception:", err);
      setProfile(null);
    } finally {
      setProfileLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  /* Sync profile saat ada event global */
  useEffect(() => {
    const handler = () => refreshProfile();
    window.addEventListener("profile-updated", handler);
    return () => window.removeEventListener("profile-updated", handler);
  }, [refreshProfile]);

  /* Merge */
  const meta = user?.user_metadata ?? {};
  const email = user?.email ?? "";

  const name =
    profile?.display_name ||
    profile?.full_name ||
    meta.full_name ||
    meta.name ||
    (email ? email.split("@")[0] : "") ||
    "User";

  const firstName = String(name).trim().split(/\s+/)[0] || "User";

  const words = String(name).trim().split(/\s+/);
  const initials =
    words.length >= 2
      ? (words[0][0] + words[1][0]).toUpperCase()
      : String(name).slice(0, 2).toUpperCase();

  const avatarUrl =
    profile?.avatar_url || meta.avatar_url || meta.picture || null;

  const coverUrl = profile?.cover_url || null;

  return {
    user,
    loading,
    profileLoading,
    name,
    firstName,
    initials,
    email,
    avatarUrl,
    coverUrl,
    profile,
    refreshProfile,
  };
}