"use client";
import 'tiptap-community-pages/styles.css'
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import AppSidebar from "./components/AppSidebar";
import { useUser } from "@/lib/hooks/useUser";
import { Press_Start_2P } from "next/font/google";

const minecraftFont = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-minecraft",
});

const NOTEBOOK_RESERVED = ["extensions", "archive", "trash", "new", "docs"];
const FULL_SCREEN_PAGES = ["/connectivity", "/notebook", "/search", "/ai"];

export default function AppLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, loading } = useUser();

  const notebookSegment = pathname?.split("/")[2];
  const isEditorPage =
    pathname?.startsWith("/notebook/") &&
    !!notebookSegment &&
    !NOTEBOOK_RESERVED.includes(notebookSegment);

  const isFullScreenPage = FULL_SCREEN_PAGES.some((p) =>
    pathname?.startsWith(p)
  );

  // 👇 Pisahkan pendeteksian Docs dan Jurnal
  const isDocsPage = pathname?.startsWith("/notebook/docs");
  const isJournalDetailPage = 
    pathname?.includes("/journal/") || 
    pathname?.includes("/jurnal/");

  const hideSidebar = isDocsPage || isJournalDetailPage;

  /* ============================================================
     LOADING & GUEST MODE (Tetap sama)
     ============================================================ */
  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-white dark:bg-[#0a0a0a] transition-colors">
        <div className="flex flex-col items-center gap-3">
          <img src="/images/icon.svg" alt="Leeyah" className="h-10 w-auto object-contain dark:brightness-0 dark:invert" />
          <span className="text-[10px] font-medium uppercase tracking-[0.25em] text-gray-400 dark:text-gray-500">Memuat...</span>
        </div>
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-200 border-t-gray-800 dark:border-white/10 dark:border-t-white" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex h-screen w-full overflow-hidden bg-white font-sans text-gray-900 antialiased dark:bg-[#0a0a0a] dark:text-white">
        <main className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">{children}</main>
      </div>
    );
  }

  /* ============================================================
     LOGGED IN
     ============================================================ */
  return (
    <div 
      className={`flex h-[100dvh] w-full flex-col overflow-hidden font-sans text-gray-900 antialiased dark:text-white transition-colors ${
        isDocsPage 
          ? "bg-white" // 👈 Pastikan background DocsPage putih bersih
          : isJournalDetailPage 
            ? "bg-[#faf9f6]" 
            : "bg-[url('/images/bgin.jpg')] bg-cover bg-center bg-no-repeat bg-fixed"
      }`}
    >
      {!hideSidebar && <AppSidebar />}

      {isEditorPage ? (
        /* ─── EDITOR NOTEBOOK ─── */
        <div className="relative flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden pt-14">
          {children}
        </div>
      ) : isDocsPage ? (
        /* ─── HALAMAN DOCS (Full Screen, No Padding Top) ─── */
        <div className="relative flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {children}
        </div>
      ) : isFullScreenPage ? (
        /* ─── FULL SCREEN LAINNYA ─── */
        <div
          className={`relative flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden pb-[calc(4rem+env(safe-area-inset-bottom,0px))] md:pb-0 ${
            pathname === "/ai" ? "pt-0" : "pt-14"
          }`}
        >
          {children}
        </div>
      ) : (
        /* ─── HALAMAN SCROLLABLE (Jurnal, Dashboard, dll) ─── */
        <div className="relative flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-y-auto pt-14 pb-[calc(5rem+env(safe-area-inset-bottom,0px))] md:pb-0 [scrollbar-width:thin]">
          <div className="flex min-h-full flex-col">
            <div className="flex-1">{children}</div>
          </div>
        </div>
      )}
    </div>
  );
}