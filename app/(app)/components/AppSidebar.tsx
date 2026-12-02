"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Plus,
  Blocks,
  Network,
  LayoutDashboard,
  Folder as FolderIcon,
  Settings,
  Headphones,
  LogOut,
  Bot,
  Inbox,
  Calendar,
  BarChart3,
  X,
  Box,
  Terminal,
  Menu,
  Users,
  Search,
  Bookmark,
  FileText,
  LayoutGrid,
  PanelLeft,
  User,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/lib/hooks/useUser";
import UpgradeModal from "@/app/(app)/dashboard/components/UpgradeModal";

// Import Komponen Search
import HeaderSearch from "./HeaderSearch";

type NavItem = {
  key: string;
  label: string;
  icon: React.ComponentType<{
    size?: number;
    strokeWidth?: number;
    className?: string;
  }>;
  href: string;
  desktopOnly?: boolean;
  badge?: string;
};

// Nav untuk Drawer Mobile
const ALL_NAV: NavItem[] = [
  { key: "connectivity", label: "Connectivity", icon: Network, href: "/connectivity" },
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
  { key: "inbox", label: "Inbox", icon: Inbox, href: "/inbox" },
  { key: "communities", label: "Communities", icon: Users, href: "/communities" },
  { key: "projects", label: "Projects", icon: FolderIcon, href: "/notebook" },
  { key: "extensions", label: "Extensions", icon: Blocks, href: "/notebook/extensions" },
  { key: "calendar", label: "Calendar", icon: Calendar, href: "/calendar" },
  { key: "reports", label: "Reports", icon: BarChart3, href: "/reports" },
  { key: "terminal", label: "Terminal", icon: Terminal, href: "/terminal", badge: "APP" },
  { key: "help", label: "Help & Center", icon: Headphones, href: "/support" },
  { key: "settings", label: "Settings", icon: Settings, href: "/settings" },
];

const NOTEBOOK_RESERVED = ["extensions", "trash", "new", "referensi", "settings"];

export default function AppSidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const { avatarUrl, initials, name } = useUser();

  const [showUpgrade, setShowUpgrade] = useState(false);
  const [isElectron, setIsElectron] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  // State untuk kontrol buka/tutup search bar di tengah
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const api = (window as any).electronAPI;
      setIsElectron(!!api?.isElectron);
    }
  }, []);

  // Tutup menu/sidebar/search saat pindah halaman
  useEffect(() => {
    setMobileSidebarOpen(false);
    setUserMenuOpen(false);
    setHoveredKey(null);
    setIsSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.style.overflow = mobileSidebarOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileSidebarOpen]);

  useEffect(() => {
    if (!userMenuOpen) return;
    const handler = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [userMenuOpen]);

  const notebookSegment = pathname?.split("/")[2];
  const isEditorPage =
    pathname?.startsWith("/notebook/") &&
    !!notebookSegment &&
    !NOTEBOOK_RESERVED.includes(notebookSegment);

  const hideMobileBottomNav = isEditorPage;

  const isActive = (href: string) => {
    if (href === "/notebook") return pathname === "/notebook";
    return pathname === href || pathname?.startsWith(href + "/");
  };

  const visibleNav = ALL_NAV.filter((n) => !n.desktopOnly || isElectron);

  const handleLogout = async () => {
    if (!confirm("Yakin mau logout?")) return;
    try {
      const supabase = createClient();
      await supabase.auth.signOut({ scope: "global" });
    } catch (err) {
      console.error("[Logout] signOut error:", err);
    }
    if (typeof document !== "undefined") {
      document.cookie.split(";").forEach((c) => {
        const n = c.split("=")[0].trim();
        if (n.startsWith("sb-")) {
          document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
        }
      });
    }
    window.location.href = "/login";
  };

  const closeMobile = () => setMobileSidebarOpen(false);

  const Logo = ({ size = "md", onClick }: { size?: "sm" | "md" | "lg"; onClick?: () => void; }) => {
    const sizes = {
      sm: "h-6 w-auto",
      md: "h-7 w-auto",
      lg: "h-8 w-auto",
    }[size];

    return (
      <button
        type="button"
        onClick={onClick || (() => router.push("/ai"))}
        className="flex shrink-0 items-center justify-center transition-opacity hover:opacity-80"
        title="Leeyah AI"
        aria-label="Leeyah AI"
      >
       <img src="/images/icon.svg" alt="Leeyah" className={`${sizes} object-contain brightness-0 invert`} />
      </button>
    );
  };

  const DrawerContent = () => (
    <>
      <div className="mb-4 flex shrink-0 items-center justify-between px-2">
        <div className="flex items-center gap-2">
          <Logo size="md" onClick={() => router.push("/ai")} />
        </div>
        <button
          type="button"
          onClick={closeMobile}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"
        >
          <X size={16} />
        </button>
      </div>

      <button
        type="button"
        onClick={() => router.push("/ai")}
        className={`flex h-9 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-semibold transition-all ${
          isActive("/ai") ? "bg-gray-900 text-white" : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
        }`}
      >
        <Bot size={17} strokeWidth={isActive("/ai") ? 2.4 : 2} />
        <span className="truncate">Leeyah AI</span>
      </button>

      <div className="my-2 h-px shrink-0 bg-gray-100" />

      <nav className="flex flex-col gap-0.5">
        {visibleNav.map(({ key, label, icon: Icon, href, badge }) => {
          const active = isActive(href);
          return (
            <button
              key={key}
              type="button"
              onClick={() => router.push(href)}
              className={`flex h-9 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-semibold transition-all ${
                active ? "bg-gray-900 text-white" : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
              }`}
            >
              <Icon size={17} strokeWidth={active ? 2.4 : 2} />
              <span className="truncate">{label}</span>
              {badge && (
                <span className="ml-auto rounded-md border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-emerald-600">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="relative mt-auto shrink-0 overflow-hidden rounded-2xl border border-gray-200 bg-gradient-to-b from-gray-50 to-white p-4">
        <div className="mb-3 flex justify-center">
          <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-gray-100 to-gray-50 ring-1 ring-gray-200">
            <Box size={22} className="relative text-gray-800" strokeWidth={1.5} />
          </div>
        </div>
        <div className="mb-3 text-center">
          <p className="mb-1 text-[13px] font-bold text-gray-900">Upgrade to Pro!</p>
          <p className="text-[11px] leading-snug text-gray-500">Unlock Premium Features</p>
        </div>
        <button
          type="button"
          onClick={() => setShowUpgrade(true)}
          className="w-full rounded-lg bg-gray-900 py-2 text-[12px] font-semibold text-white transition-all hover:bg-gray-800 active:scale-[0.98]"
        >
          Upgrade Now
        </button>
      </div>

      <button
        type="button"
        onClick={handleLogout}
        className="mt-3 flex h-9 w-full shrink-0 items-center gap-3 rounded-lg px-3 text-left text-sm font-medium text-gray-500 transition-all hover:bg-red-50 hover:text-red-500"
      >
        <LogOut size={17} strokeWidth={2} />
        <span className="truncate">Log out</span>
      </button>
    </>
  );

  return (
    <>
      {/* =======================================================
          DESKTOP HEADER (3 Kolom Layout)
         ======================================================= */}
      <header className="fixed left-0 right-0 top-0 z-40 hidden h-[72px] items-center justify-between bg-transparent px-8 md:flex">
        
        {/* 1. Sisi Kiri: Logo & Toggle Sidebar */}
        <div className="flex w-1/3 items-center justify-start gap-3">
          <button
            onClick={() => router.push("/ai")}
            className="flex items-center gap-2 transition-opacity hover:opacity-80"
          >
           <img src="/images/icon.svg" alt="Leeyah" className="h-8 w-auto object-contain brightness-0 invert" />
          </button>
          
          <button className="ml-2 flex h-8 w-8 items-center justify-center rounded-lg text-gray-300 hover:text-white transition-colors">
            <PanelLeft size={20} />
          </button>
        </div>

        {/* 2. Sisi Tengah: Search Bar (Hanya muncul jika isSearchOpen = true) */}
        <div className="flex w-1/3 items-center justify-center">
          {isSearchOpen && (
            <HeaderSearch onClose={() => setIsSearchOpen(false)} />
          )}
        </div>

        {/* 3. Sisi Kanan: Kapsul Gelap berisi Icon */}
        <div className="flex w-1/3 items-center justify-end">
          <div className="flex items-center gap-1.5 rounded-2xl border border-white/10 bg-[#1C1F26]/80 px-4 py-2.5 backdrop-blur-md shadow-lg">
            
            {/* TOMBOL SEARCH (Untuk memunculkan HeaderSearch) */}
            <button 
              onClick={() => setIsSearchOpen(true)} 
              className={`p-2 transition-colors ${isSearchOpen ? "text-white" : "text-gray-400 hover:text-white"}`}
            >
              <Search size={18} strokeWidth={isSearchOpen ? 2.5 : 2.2} />
            </button>

            {/* Bookmark */}
            <button onClick={() => router.push("/bookmarks")} className="p-2 text-gray-400 hover:text-white transition-colors">
              <Bookmark size={18} strokeWidth={2.2} />
            </button>
            
            {/* Document / File (LANGSUNG BUKA MODAL BUAT DOKUMEN) */}
            <button onClick={() => router.push("/notebook?action=create-doc")} className="p-2 text-gray-400 hover:text-white transition-colors" title="Buat Dokumen Baru">
              <FileText size={18} strokeWidth={2.2} />
            </button>
            
            {/* Dashboard / Grid */}
            <button onClick={() => router.push("/dashboard")} className="p-2 text-gray-400 hover:text-white transition-colors">
              <LayoutGrid size={18} strokeWidth={2.2} />
            </button>
            
            {/* Connectivity */}
            <button onClick={() => router.push("/connectivity")} className="p-2 text-gray-400 hover:text-white transition-colors">
              <Network size={18} strokeWidth={2.2} />
            </button>
            
            {/* Folder (Projects / Notebook) */}
            <button onClick={() => router.push("/notebook")} className="p-2 text-gray-400 hover:text-white transition-colors">
              <FolderIcon size={18} strokeWidth={2.2} />
            </button>
            
            {/* Extensions (Menggantikan Folder Plus) */}
            <button onClick={() => router.push("/notebook/extensions")} className="p-2 text-gray-400 hover:text-white transition-colors" title="Extensions">
              <Blocks size={18} strokeWidth={2.2} />
            </button>

            <div className="mx-1 h-5 w-px bg-white/20" />

            {/* User Profile Dropdown */}
            <div ref={userMenuRef} className="relative flex items-center">
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                className="flex h-7 w-7 items-center justify-center rounded-full overflow-hidden border border-white/20 hover:border-white transition-colors"
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt={name} className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center bg-gray-700 text-[10px] font-bold text-white">
                    {initials || <User size={14} />}
                  </span>
                )}
              </button>

              {/* DROPDOWN MENU - TEMA GLASSMORPHISM */}
              {userMenuOpen && (
                <div className="absolute right-0 top-full z-50 mt-3 w-56 overflow-hidden rounded-xl border border-white/10 bg-[#1C1F26]/95 shadow-xl backdrop-blur-xl">
                  <div className="flex items-center gap-2.5 border-b border-white/10 px-3 py-3">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt={name} className="h-9 w-9 rounded-full object-cover" />
                    ) : (
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-gray-700 to-gray-900 text-[11px] font-bold text-white">
                        {initials}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">{name || "User"}</p>
                      <p className="truncate text-[10px] text-gray-400">Free Plan</p>
                    </div>
                  </div>
                  
                  <div className="p-1">
                    {/* Menu Profile */}
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        router.push("/profile");
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm text-gray-200 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <User size={14} />
                      Profile
                    </button>

                    {/* Menu Support */}
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        router.push("/support");
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm text-gray-200 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <Headphones size={14} />
                      Support
                    </button>

                    <div className="my-1 h-px w-full bg-white/10" />

                    {/* Menu Logout */}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm text-red-400 transition-colors hover:bg-red-500/20"
                    >
                      <LogOut size={14} />
                      Log out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* =======================================================
          MOBILE HEADER
         ======================================================= */}
      <div className="fixed left-0 right-0 top-0 z-30 flex h-14 items-center gap-2 border-b border-gray-200 bg-white px-4 md:hidden">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(true)}
          aria-label="Buka menu"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 active:scale-95"
        >
          <Menu size={20} strokeWidth={2} />
        </button>

        <Logo size="sm" onClick={() => router.push("/ai")} />

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => router.push("/ai")}
            aria-label="Cari"
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900"
          >
            <Search size={18} />
          </button>
        </div>
      </div>

      {/* OVERLAY & DRAWER MOBILE */}
      {mobileSidebarOpen && (
        <div
          onClick={closeMobile}
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm md:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed left-0 top-0 z-50 flex h-[100dvh] w-[280px] flex-col overflow-y-auto border-r border-gray-200 bg-white px-3 py-4 shadow-2xl transition-transform duration-300 ease-out md:hidden ${
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <DrawerContent />
      </aside>

      {/* BOTTOM NAV MOBILE */}
      {!hideMobileBottomNav && (
        <nav className="fixed bottom-0 left-0 right-0 z-30 flex h-16 items-center justify-around border-t border-gray-200 bg-white md:hidden">
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-2 ${
              isActive("/dashboard") ? "text-gray-900" : "text-gray-400"
            }`}
          >
            <LayoutDashboard size={20} strokeWidth={isActive("/dashboard") ? 2.4 : 2} />
          </button>

          <button
            type="button"
            onClick={() => router.push("/ai")}
            className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-2 ${
              isActive("/ai") ? "text-gray-900" : "text-gray-400"
            }`}
          >
            <Bot size={20} strokeWidth={isActive("/ai") ? 2.4 : 2} />
          </button>

          <button
            type="button"
            onClick={() => router.push("/notebook")}
            className="flex flex-1 flex-col items-center justify-center gap-0.5 py-2"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-900 text-white shadow-sm transition-transform active:scale-90">
              <Plus size={16} strokeWidth={2.4} />
            </span>
          </button>

          <button
            type="button"
            onClick={() => router.push("/inbox")}
            className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-2 ${
              isActive("/inbox") ? "text-gray-900" : "text-gray-400"
            }`}
          >
            <Inbox size={20} strokeWidth={isActive("/inbox") ? 2.4 : 2} />
          </button>

          <button
            type="button"
            onClick={() => router.push("/profile")}
            className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-2 ${
              isActive("/profile") ? "text-gray-900" : "text-gray-400"
            }`}
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={name}
                className={`h-6 w-6 rounded-full object-cover ring-1 ${
                  isActive("/profile") ? "ring-gray-900" : "ring-gray-300"
                }`}
              />
            ) : (
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-gray-700 to-gray-900 text-[9px] font-bold text-white ring-1 ring-gray-300">
                {initials}
              </span>
            )}
          </button>
        </nav>
      )}

      <UpgradeModal isOpen={showUpgrade} onClose={() => setShowUpgrade(false)} />
    </>
  );
}