"use client";

import { useCallback, useEffect, useState } from "react";

/* ============================================================
   FeatureKey — SUDAH DITAMBAH "remove-bg"
   ============================================================ */
export type FeatureKey = "research" | "typo" | "grammar" | "remove-bg";

const STORAGE_KEY = "notebook_enabled_features";
const EVENT_NAME = "notebook-features-changed";

const DEFAULT: Record<FeatureKey, boolean> = {
  research: false,
  typo: false,
  grammar: false,
  "remove-bg": false,
};

/* ============================================================
   READ
   ============================================================ */
function readFeatures(): Record<FeatureKey, boolean> {
  if (typeof window === "undefined") return DEFAULT;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT;
    const parsed = JSON.parse(raw);

    /* Migrasi format lama (array) */
    if (Array.isArray(parsed)) {
      return {
        research:
          parsed.includes("research") || parsed.includes("research-panel"),
        typo: parsed.includes("typo") || parsed.includes("typo-checker"),
        grammar:
          parsed.includes("grammar") || parsed.includes("grammar-checker"),
        "remove-bg":
          parsed.includes("remove-bg") || parsed.includes("remove-bg-image"),
      };
    }

    /* Format map */
    return {
      research: parsed.research === true,
      typo: parsed.typo === true,
      grammar: parsed.grammar === true,
      "remove-bg": parsed["remove-bg"] === true,
    };
  } catch {
    return DEFAULT;
  }
}

/* ============================================================
   WRITE
   ============================================================ */
function writeFeatures(features: Record<FeatureKey, boolean>) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    let map: Record<string, boolean> = {};

    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        parsed.forEach((id: string) => (map[id] = true));
      } else {
        map = parsed;
      }
    }

    Object.assign(map, features);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  } catch {}
}

/* ============================================================
   HOOK
   ============================================================ */
export function useEnabledFeatures() {
  const [features, setFeatures] =
    useState<Record<FeatureKey, boolean>>(DEFAULT);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setFeatures(readFeatures());
  }, []);

  useEffect(() => {
    refresh();
    setLoading(false);

    const handler = () => refresh();
    window.addEventListener(EVENT_NAME, handler);
    window.addEventListener("storage", handler);

    return () => {
      window.removeEventListener(EVENT_NAME, handler);
      window.removeEventListener("storage", handler);
    };
  }, [refresh]);

  const toggle = useCallback(
    (key: FeatureKey) => {
      const next = !features[key];
      writeFeatures({ ...features, [key]: next });
    },
    [features]
  );

  return { features, toggle, loading };
}