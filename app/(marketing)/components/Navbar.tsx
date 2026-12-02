"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";

// Menu disesuaikan: project → future, contact → dev
const navItems = [
  ["/", "Home"],
  ["/about", "About"],
  ["/future", "Feature"],    // ← dulu /project
  ["/dev", "Dev"],          // ← dulu /contact
] as const;

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <nav className="absolute top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-6 sm:px-10 md:py-8">
        
        {/* LOGO */}
        <Link href="/" className="flex items-center">
          <img
            src="/images/icon.svg"
            alt="Leeyah"
            className="h-8 w-auto object-contain brightness-0 invert"
          />
        </Link>

        {/* MENU DESKTOP */}
        <div className="hidden items-center space-x-8 md:flex">
          {navItems.map(([href, label]) => {
            const isActive =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`text-sm font-medium transition-colors ${
                  isActive ? "text-white" : "text-white/60 hover:text-white"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </div>

        {/* TOMBOL */}
        <div className="hidden items-center md:flex">
          <Link
            href="/register"
            className="rounded-[15px] border border-white/30 bg-white/10 px-6 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition-all hover:bg-white/20"
          >
            Start a project
          </Link>
        </div>

        {/* HAMBURGER */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="text-white md:hidden"
        >
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {/* MOBILE DROPDOWN */}
      {mobileOpen && (
        <div className="absolute top-20 left-4 right-4 z-40 rounded-2xl border border-white/10 bg-black/90 p-4 backdrop-blur-md md:hidden">
          <div className="space-y-2">
            {navItems.map(([href, label]) => {
              const isActive =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className={`block rounded-xl px-4 py-3 text-base font-medium transition-colors ${
                    isActive
                      ? "bg-white/10 text-white"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
            <hr className="my-2 border-white/10" />
            <Link
              href="/register"
              onClick={() => setMobileOpen(false)}
              className="block rounded-[15px] border border-white/30 bg-white/10 px-4 py-3 text-center font-medium text-white transition-colors hover:bg-white/20"
            >
              Start a project
            </Link>
          </div>
        </div>
      )}
    </>
  );
}