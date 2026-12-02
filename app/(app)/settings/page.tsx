"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Settings as SettingsIcon,
  Search,
  User,
  FileText,
  Calendar as CalendarIcon,
  MessageSquare,
  Palette,
  Share2,
  Bell,
  Users,
  Headphones,
  LogOut,
  X,
  GripVertical,
} from "lucide-react";
import { useTheme, type Theme } from "@/lib/hooks/useTheme";

/* ============================================================
   BRAND ICONS — inline SVG
   (lucide-react v0.4xx+ hapus brand icon karena trademark)
   ⚡ DITARUH DI ATAS sebelum NAV_GROUPS biar gak error hoisting
   ============================================================ */
function LinkedinIcon({ size = 14 }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.063 2.063 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

function TwitterIcon({ size = 14 }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function GithubIcon({ size = 14 }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

/* ============================================================
   TYPES
   ============================================================ */
type SectionKey =
  | "general"
  | "edit-profile"
  | "document"
  | "calendar"
  | "message-media"
  | "themes"
  | "social-media"
  | "apps-integration"
  | "personal"
  | "workspace";

type NavItem = {
  key: SectionKey;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

/* ============================================================
   NAV CONFIG
   ============================================================ */
const NAV_GROUPS: NavGroup[] = [
  {
    label: "Profile",
    items: [
      { key: "general", label: "General", icon: SettingsIcon },
      { key: "edit-profile", label: "Edit Profile", icon: User },
      { key: "document", label: "Document", icon: FileText },
      { key: "calendar", label: "Calendar", icon: CalendarIcon },
    ],
  },
  {
    label: "Preferences",
    items: [
      { key: "message-media", label: "Message & Media", icon: MessageSquare },
      { key: "themes", label: "Themes", icon: Palette },
    ],
  },
  {
    label: "Apps",
    items: [
      { key: "social-media", label: "Social Media", icon: Share2 },
      {
        key: "apps-integration",
        label: "Apps Integration",
        icon: GithubIcon,
      },
    ],
  },
  {
    label: "Notification",
    items: [
      { key: "personal", label: "Personal", icon: Bell },
      { key: "workspace", label: "Workspace", icon: Users },
    ],
  },
];

/* ============================================================
   THEME PREVIEW CARD
   ============================================================ */
function ThemePreview({
  variant,
}: {
  variant: "white" | "dark" | "cosmic";
}) {
  const config = {
    white: {
      bg: "#e5e7eb",
      window: "#ffffff",
      sidebar: "#ffffff",
      content: "#ffffff",
      contentBorder: "#e5e7eb",
      lines: "#d1d5db",
      accent: "#3b82f6",
      text: "#111827",
    },
    dark: {
      bg: "#1f2937",
      window: "#111827",
      sidebar: "#0f172a",
      content: "#1f2937",
      contentBorder: "#374151",
      lines: "#4b5563",
      accent: "#60a5fa",
      text: "#f9fafb",
    },
    cosmic: {
      bg: "#1e1b4b",
      window: "#312e81",
      sidebar: "#1e1b4b",
      content: "#312e81",
      contentBorder: "#4338ca",
      lines: "#6366f1",
      accent: "#a78bfa",
      text: "#f9fafb",
    },
  }[variant];

  return (
    <div
      className="relative aspect-[4/3] w-full overflow-hidden rounded-lg"
      style={{ background: config.bg }}
    >
      <div
        className="absolute bottom-4 left-3 right-3 top-4 flex flex-col overflow-hidden rounded-md shadow-sm"
        style={{ background: config.window }}
      >
        {/* Titlebar */}
        <div
          className="flex h-3 items-center gap-1 px-2"
          style={{ background: config.sidebar }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: config.accent }}
          />
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: config.lines }}
          />
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: config.lines }}
          />
        </div>

        {/* Body */}
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <div
            className="flex w-1/4 flex-col gap-1 p-1.5"
            style={{ background: config.sidebar }}
          >
            <div
              className="h-1 rounded"
              style={{ background: config.accent, width: "70%" }}
            />
            <div
              className="h-0.5 rounded"
              style={{ background: config.lines, width: "90%" }}
            />
            <div
              className="h-0.5 rounded"
              style={{ background: config.lines, width: "60%" }}
            />
            <div
              className="h-0.5 rounded"
              style={{ background: config.lines, width: "80%" }}
            />
          </div>

          {/* Content */}
          <div
            className="flex flex-1 flex-col gap-1.5 p-2"
            style={{ background: config.content }}
          >
            <div
              className="h-1.5 w-1/3 rounded"
              style={{ background: config.text, opacity: 0.7 }}
            />
            <div
              className="h-2 flex-1 rounded-sm border"
              style={{
                background: config.content,
                borderColor: config.contentBorder,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   THEME OPTION CARD
   ============================================================ */
function ThemeOption({
  variant,
  label,
  active,
  onSelect,
}: {
  variant: "white" | "dark" | "cosmic";
  label: string;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group flex flex-col overflow-hidden rounded-lg border bg-white p-2.5 text-left transition-all dark:bg-gray-900 ${
        active
          ? "border-blue-500 ring-2 ring-blue-500/20"
          : "border-gray-200 hover:border-gray-300 dark:border-gray-800 dark:hover:border-gray-700"
      }`}
    >
      <ThemePreview variant={variant} />

      <div className="mt-3 flex items-center gap-2 px-0.5 pb-0.5">
        <span
          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
            active
              ? "border-blue-500 bg-blue-500"
              : "border-gray-300 dark:border-gray-600"
          }`}
        >
          {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
        </span>
        <span className="truncate text-[11px] font-medium text-gray-800 dark:text-gray-200">
          {label}
        </span>
      </div>
    </button>
  );
}

/* ============================================================
   INTEGRATION ROW
   ============================================================ */
function IntegrationRow({
  icon: Icon,
  label,
  variant,
  onAction,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  variant: "connect" | "unbound";
  onAction?: () => void;
}) {
  return (
    <div className="flex items-center gap-3 border-b border-gray-100 py-3 last:border-b-0 dark:border-gray-800">
      <GripVertical
        size={12}
        className="shrink-0 cursor-grab text-gray-300 dark:text-gray-700"
      />

      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
        <Icon size={14} />
      </div>

      <p className="min-w-0 flex-1 truncate text-xs text-gray-700 dark:text-gray-300">
        {label}
      </p>

      {variant === "connect" ? (
        <button
          type="button"
          onClick={onAction}
          className="shrink-0 rounded-md bg-blue-600 px-3 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-blue-700"
        >
          Connect →
        </button>
      ) : (
        <button
          type="button"
          onClick={onAction}
          className="flex shrink-0 items-center gap-1 rounded-md border border-red-500 px-3 py-1.5 text-[11px] font-medium text-red-500 transition-colors hover:bg-red-50 dark:hover:bg-red-950/30"
        >
          Unbound ×
        </button>
      )}
    </div>
  );
}

/* ============================================================
   MAIN PAGE
   ============================================================ */
export default function SettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [activeSection, setActiveSection] = useState<SectionKey>("themes");

  const handleClose = () => {
    router.back();
  };

return (
  <div className="flex h-full w-full flex-col overflow-hidden bg-white dark:bg-gray-950">
    {/* Header bar dengan tombol close */}
    <div className="flex h-14 shrink-0 items-center justify-between border-b border-gray-100 bg-white px-4 dark:border-gray-800 dark:bg-gray-950 md:px-6">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-800">
          <SettingsIcon size={15} className="text-gray-800 dark:text-gray-200" />
        </div>
        <div>
          <p className="text-sm font-bold text-gray-900 dark:text-white">
            Setting
          </p>
          <p className="text-[10px] text-gray-500 dark:text-gray-400">
            Preferensi & integrasi
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={handleClose}
        className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-white"
        aria-label="Tutup"
      >
        <X size={16} />
      </button>
    </div>

    {/* Body: sidebar + content */}
    <div className="flex min-h-0 flex-1 overflow-hidden">
      {/* SIDEBAR */}
      <aside className="hidden w-[240px] shrink-0 flex-col border-r border-gray-100 bg-gray-50/60 md:flex dark:border-gray-800 dark:bg-gray-900/40">
        {/* Nav */}
        <div className="flex-1 overflow-y-auto py-4 [scrollbar-width:thin]">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="mb-4">
              <p className="mb-1 px-4 text-[9px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                {group.label}
              </p>
              <nav>
                {group.items.map(({ key, label, icon: Icon }) => {
                  const isActive = activeSection === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveSection(key)}
                      className={`flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs transition-colors ${
                        isActive
                          ? "bg-blue-50 font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                          : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800/60"
                      }`}
                    >
                      <Icon size={13} />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          ))}

          {/* Bottom items */}
          <div className="mt-2 border-t border-gray-100 px-4 py-3 dark:border-gray-800">
            <button
              type="button"
              className="flex w-full items-center gap-2.5 py-2 text-left text-xs text-gray-600 transition-colors hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
            >
              <Headphones size={13} />
              Support Center
            </button>
            <button
              type="button"
              className="flex w-full items-center gap-2.5 py-2 text-left text-xs text-red-500 transition-colors hover:text-red-600"
            >
              <LogOut size={13} />
              Log Out
            </button>
          </div>
        </div>
      </aside>

      {/* CONTENT */}
      <div className="flex-1 overflow-y-auto px-5 py-6 [scrollbar-width:thin] md:px-8">
        {/* ---- THEMES SECTION ---- */}
        {activeSection === "themes" && (
          <>
            <div className="mb-6">
              <h2 className="mb-1 text-base font-bold text-gray-900 dark:text-white">
                Select Theme
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Customizing your workspace, make it more enjoyable and
                comfortable to work!{" "}
                <button
                  type="button"
                  className="text-blue-600 hover:underline dark:text-blue-400"
                >
                  Create custom theme
                </button>
              </p>
            </div>

            {/* Theme cards */}
            <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <ThemeOption
                variant="white"
                label="System (White Theme)"
                active={theme === "light"}
                onSelect={() => setTheme("light")}
              />
              <ThemeOption
                variant="dark"
                label="System (Dark Theme)"
                active={theme === "dark"}
                onSelect={() => setTheme("dark")}
              />
              <ThemeOption
                variant="cosmic"
                label="Cosmic Soft Blue"
                active={theme === "cosmic"}
                onSelect={() => setTheme("cosmic")}
              />
            </div>

            <div className="my-6 h-px bg-gray-100 dark:bg-gray-800" />

            {/* ---- APPS & INTEGRATION ---- */}
            <div className="mb-4">
              <h2 className="mb-1 text-base font-bold text-gray-900 dark:text-white">
                Apps & Integration
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Improve communication and productivity by utilizing social
                media share, Slack, and Github integration
              </p>
            </div>

            {/* Social Media */}
            <div className="mb-6">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                Social Media
              </p>
              <div className="rounded-lg border border-gray-100 bg-white px-3 dark:border-gray-800 dark:bg-gray-900">
                <IntegrationRow
                  icon={LinkedinIcon}
                  label="Connect LinkedIn Account"
                  variant="connect"
                />
                <IntegrationRow
                  icon={Share2}
                  label="Connect Indeed Account"
                  variant="connect"
                />
                <IntegrationRow
                  icon={TwitterIcon}
                  label="@Erik_Garnacho"
                  variant="unbound"
                />
              </div>
            </div>

            {/* Apps Integration */}
            <div className="mb-6">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                Apps Integration
              </p>
              <div className="rounded-lg border border-gray-100 bg-white px-3 dark:border-gray-800 dark:bg-gray-900">
                <IntegrationRow
                  icon={GithubIcon}
                  label="Erik Garnacho's Github"
                  variant="unbound"
                />
              </div>
            </div>
          </>
        )}

        {/* ---- OTHER SECTIONS (placeholder) ---- */}
        {activeSection !== "themes" && (
          <div className="flex h-full items-center justify-center">
            <div className="text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
                <SettingsIcon size={22} className="text-gray-400" />
              </div>
              <p className="text-sm font-semibold capitalize text-gray-800 dark:text-gray-200">
                {activeSection.replace(/-/g, " ")}
              </p>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Coming soon
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  </div>
);
}