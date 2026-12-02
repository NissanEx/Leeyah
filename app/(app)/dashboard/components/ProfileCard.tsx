"use client";

import Link from "next/link";
import {
  BadgeCheck,
  Network,
} from "lucide-react";
import { useUser } from "@/lib/hooks/useUser";
import type { RecentNote } from "@/lib/recentNotes";
import type { DashboardStats } from "./useDashboardData";

/* ============================================================
   BRAND ICON SVG (Instagram, LinkedIn, Facebook)
   ============================================================ */
function FacebookIcon({ size = 24, className = "" }: { size?: number; className?: string; }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}
function LinkedinIcon({ size = 24, className = "" }: { size?: number; className?: string; }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}
function InstagramIcon({ size = 24, className = "" }: { size?: number; className?: string; }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

const SOCIAL_LINKS = [
  { key: "instagram", href: "https://instagram.com", Icon: InstagramIcon, label: "Instagram" },
  { key: "linkedin", href: "https://linkedin.com", Icon: LinkedinIcon, label: "LinkedIn" },
  { key: "facebook", href: "https://facebook.com", Icon: FacebookIcon, label: "Facebook" },
];

type Props = {
  stats: DashboardStats;
  recentNotes: RecentNote[];
  loading: boolean;
};

/* ============================================================
   MAIN COMPONENT
   ============================================================ */
export default function ProfileCard({ loading }: Props) {
  const { name, initials, avatarUrl, coverUrl } = useUser();

  const displayName = name || "User";

  return (
    // Wrapper utama: dibuat relative dan overflow-hidden (avatar akan di luar batas cover)
    <div className="relative flex flex-col overflow-hidden rounded-[24px] border border-white/20 bg-[#2C353D]/70 shadow-xl backdrop-blur-xl">
      
      {/* ============================================================
          COVER IMAGE
          ============================================================ */}
      <div className="relative h-[100px] w-full shrink-0 sm:h-[120px]">
        {coverUrl ? (
          <img
            src={coverUrl}
            alt="Cover"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-r from-gray-700 to-gray-900" />
        )}
      </div>

      {/* ============================================================
          AREA KONTEN (Nama, Sosmed, Tombol)
          ============================================================ */}
      <div className="relative px-4 pt-3 pb-4 sm:px-5">
        
        {/* Avatar - Diposisikan Absolute agar menumpuk di batas Cover & Konten */}
        <div className="absolute -top-8 right-4 sm:-top-10 sm:right-5">
          <Link href="/profile" className="block">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="h-16 w-16 rounded-full border-[3px] border-[#2C353D] object-cover shadow-lg sm:h-20 sm:w-20"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full border-[3px] border-[#2C353D] bg-[#1C1F26] text-xl font-bold text-white shadow-lg sm:h-20 sm:w-20">
                {initials}
              </div>
            )}
          </Link>
        </div>

        {/* Baris Nama & Ikon Sosmed */}
        <div className="flex items-center justify-between pr-[72px] sm:pr-[88px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="truncate text-[15px] font-bold tracking-tight text-white sm:text-base">
              {displayName}
            </h3>
            <BadgeCheck size={16} className="shrink-0 text-blue-400" />
          </div>

          {/* Ikon Sosmed */}
          <div className="flex items-center gap-3 text-white/80">
            {SOCIAL_LINKS.map((s) => {
              const IconComponent = s.Icon;
              return (
                <a
                  key={s.key}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  title={s.label}
                  className="transition-colors hover:text-white"
                >
                  <IconComponent size={16} />
                </a>
              );
            })}
          </div>
        </div>

        {/* Tombol Terhubung */}
        <div className="mt-4">
          <Link
            href="/connectivity"
            className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 transition-colors hover:bg-white/10"
          >
            <div className="flex items-center gap-2">
              <Network size={15} className="text-white/80" />
              <span className="text-[13px] font-medium text-white/90">
                Terhubung
              </span>
            </div>
            
            {/* Tumpukan Avatar (Diperbaiki dengan ring gelap agar tidak menyatu) */}
            <div className="flex items-center -space-x-2">
              <div className="h-[22px] w-[22px] rounded-full bg-gray-400 ring-2 ring-[#2C353D]" />
              <div className="h-[22px] w-[22px] rounded-full bg-gray-500 ring-2 ring-[#2C353D]" />
              <div className="h-[22px] w-[22px] rounded-full bg-gray-300 ring-2 ring-[#2C353D]" />
            </div>
          </Link>
        </div>

      </div>
    </div>
  );
}