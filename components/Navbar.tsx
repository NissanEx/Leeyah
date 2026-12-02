"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

const navItems = [
  { href: "#fitur", label: "Fitur" },
  { href: "#cara-kerja", label: "Cara Kerja" },
  { href: "#artikel", label: "Artikel" },
  { href: "#statistik", label: "Statistik" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [active, setActive] = useState("");

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 50);
      let current = "";
      for (const item of navItems) {
        const el = document.getElementById(item.href.slice(1));
        if (el && window.scrollY >= el.offsetTop - 120) {
          current = item.href.slice(1);
        }
      }
      setActive(current);
    };
    window.addEventListener("scroll", onScroll);
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav
      className={`fixed w-full z-50 backdrop-blur-md border-b border-gray-800 transition-all duration-300 ${
        scrolled ? "bg-brand-dark/95 shadow-lg" : "bg-brand-dark/90"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <Link href="/" className="flex flex-col">
            <span className="text-2xl font-bold text-white tracking-tight">
              Jurnal<span className="text-brand-blue">In</span>
            </span>
            <span className="text-[10px] text-gray-400 tracking-widest">
              mesin pencari &amp; catatan riset
            </span>
          </Link>

          <div className="hidden md:flex items-center space-x-8">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={`text-sm font-medium border-b-2 px-1 py-2 transition-colors duration-300 ${
                  active === item.href.slice(1)
                    ? "text-white border-brand-blue"
                    : "text-gray-300 border-transparent hover:text-white"
                }`}
              >
                {item.label}
              </a>
            ))}
            <Link href="/login" className="text-sm text-gray-300 hover:text-white transition-colors">
              Masuk
            </Link>
            <Link
              href="/register"
              className="bg-brand-blue hover:bg-blue-600 text-white px-6 py-2 rounded-md text-sm font-medium transition-colors shadow-[0_0_15px_rgba(30,136,229,0.5)]"
            >
              Mulai
            </Link>
          </div>

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden text-gray-400 hover:text-white focus:outline-none"
            aria-label="Buka menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-brand-darker border-b border-gray-800">
          <div className="px-4 pt-2 pb-4 space-y-1">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-md text-base font-medium text-gray-300 hover:text-white"
              >
                {item.label}
              </a>
            ))}
            <Link href="/login" onClick={() => setMobileOpen(false)} className="block px-3 py-2 text-gray-300 hover:text-white">
              Masuk
            </Link>
            <Link
              href="/register"
              onClick={() => setMobileOpen(false)}
              className="block mt-2 text-center bg-brand-blue text-white px-4 py-2 rounded-md font-medium"
            >
              Mulai
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
