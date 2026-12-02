"use client";

import { useCallback, useEffect, useState } from "react";

/* ⚡ EXPORT Theme type biar bisa diimport di file lain */
export type Theme = "light" | "dark" | "cosmic" | "system";

const STORAGE_KEY = "archives-theme";

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>("system");
  const [resolved, setResolved] = useState<"light" | "dark" | "cosmic">(
    "light"
  );

  /* ============================================================
     Baca preferensi awal dari localStorage
     ============================================================ */
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY) as Theme | null;
    if (stored) setThemeState(stored);
  }, []);

  /* ============================================================
     Apply theme ke <html>
     ============================================================ */
  const applyTheme = useCallback((t: Theme) => {
    const root = document.documentElement;
    const systemDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;

    // Reset semua class dulu
    root.classList.remove("dark", "cosmic");

    if (t === "dark" || (t === "system" && systemDark)) {
      root.classList.add("dark");
      root.style.colorScheme = "dark";
      setResolved("dark");
    } else if (t === "cosmic") {
      root.classList.add("cosmic");
      root.style.colorScheme = "dark";
      setResolved("cosmic");
    } else {
      root.style.colorScheme = "light";
      setResolved("light");
    }
  }, []);

  useEffect(() => {
    applyTheme(theme);
  }, [theme, applyTheme]);

  /* ============================================================
     Listen perubahan system preference (kalau theme = "system")
     ============================================================ */
  useEffect(() => {
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => applyTheme("system");
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [theme, applyTheme]);

  /* ============================================================
     Setter + save ke localStorage
     ============================================================ */
  const setTheme = useCallback((t: Theme) => {
    localStorage.setItem(STORAGE_KEY, t);
    setThemeState(t);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(
      resolved === "dark" || resolved === "cosmic" ? "light" : "dark"
    );
  }, [resolved, setTheme]);

  return { theme, resolved, setTheme, toggleTheme };
}