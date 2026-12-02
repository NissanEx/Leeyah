import { createClient } from "@/lib/supabase/client";
import type { FeatureKey } from "@/lib/useEnabledFeatures";
import { Sparkles, AlertCircle, Languages, Eraser } from "lucide-react";
const TOOLBAR_KEYS: FeatureKey[] = ["research", "typo", "grammar"];

/**
 * Ambil semua status extension dari Supabase
 * Return: { research: true, typo: false, grammar: true }
 */
export async function getUserExtensions(): Promise<Record<string, boolean>> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return {};

  const { data, error } = await supabase
    .from("user_extensions")
    .select("extension_id, installed")
    .eq("user_id", user.id);

  if (error) {
    console.error("getUserExtensions error:", error);
    return {};
  }

  const map: Record<string, boolean> = {};
  (data || []).forEach((row) => {
    map[row.extension_id] = row.installed;
  });
  return map;
}

/**
 * Set satu extension jadi installed/uninstalled di Supabase
 */
export async function setExtensionInstalled(
  extensionId: string,
  installed: boolean
) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("User belum login");

  const { error } = await supabase.from("user_extensions").upsert(
    {
      user_id: user.id,
      extension_id: extensionId,
      installed,
      updated_at: new Date().toISOString(),
    },
    {
      onConflict: "user_id,extension_id",
    }
  );

  if (error) throw error;
}

/**
 * Cek apakah extension terpasang
 */
export async function isExtensionInstalled(
  extensionId: string
): Promise<boolean> {
  const map = await getUserExtensions();
  return map[extensionId] === true;
}

export async function getToolbarFeatures(): Promise<
  Record<FeatureKey, boolean>
> {
  const map = await getUserExtensions();
  return {
    research: map.research === true,
    typo: map.typo === true,
    grammar: map.grammar === true,
    "remove-bg": map["remove-bg"] === true,
  };
}
/**
 * Migrasi: pindahkan status dari localStorage lama ke Supabase
 * Jalankan sekali saat pertama load
 */
export async function migrateLocalStorageToSupabase() {
  if (typeof window === "undefined") return;

  const MIGRATION_KEY = "extensions_migrated_v1";
  if (localStorage.getItem(MIGRATION_KEY) === "true") return;

  const oldRaw = localStorage.getItem("notebook_enabled_features");
  if (!oldRaw) {
    localStorage.setItem(MIGRATION_KEY, "true");
    return;
  }

  try {
    const parsed = JSON.parse(oldRaw);
    for (const key of TOOLBAR_KEYS) {
      if (typeof parsed[key] === "boolean") {
        await setExtensionInstalled(key, parsed[key]);
      }
    }
    localStorage.setItem(MIGRATION_KEY, "true");
    console.log("[migrasi] Extension status → Supabase");
  } catch (err) {
    console.error("Migration failed:", err);
  }
}