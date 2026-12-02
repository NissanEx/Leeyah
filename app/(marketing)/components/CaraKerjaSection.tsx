"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Search, Layers, Bookmark, BookOpen } from "lucide-react";
import { useState } from "react";

const langkah = [
  {
    num: "01",
    icon: Search,
    title: "Amplify Intelligence",
    subtitle: "Discovery Engine",
    location: "Search · Filter · Rank",
    desc: "Temukan referensi dari ribuan jurnal terindeks dengan pencarian cerdas.",
    image: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=800&q=80",
  },
  {
    num: "02",
    icon: Layers,
    title: "Command Global Operations",
    subtitle: "Orchestration Core",
    location: "Coordinate · Comply · Execute",
    desc: "Coordinate your entire organization through orchestrated agents that ensure precision and efficiency.",
    image: "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=800&q=80",
  },
  {
    num: "03",
    icon: Bookmark,
    title: "Eliminate Silos",
    subtitle: "Unified Workspace",
    location: "Notes · PDFs · Refs",
    desc: "Satukan catatan, PDF, dan referensi dalam satu workspace terpadu.",
    image: "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&q=80",
  },
  {
    num: "04",
    icon: BookOpen,
    title: "Scale with Clarity",
    subtitle: "Growth Engine",
    location: "Manage · Track · Scale",
    desc: "Kelola ratusan sumber tanpa kehilangan fokus penelitian.",
    image: "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=800&q=80",
  },
];

const headerLeft = {
  hidden: { opacity: 0, x: -40 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.9, ease: [0.25, 0.4, 0.25, 1] as const },
  },
};

const headerRight = {
  hidden: { opacity: 0, x: 40 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.9, ease: [0.25, 0.4, 0.25, 1] as const, delay: 0.15 },
  },
};

const cardContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.5,
    },
  },
};

const cardItem = {
  hidden: { opacity: 0, y: 60, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.8, ease: [0.25, 0.4, 0.25, 1] as const },
  },
};

export function CaraKerjaSection() {
  const [activeIndex, setActiveIndex] = useState(1);
  const active = langkah[activeIndex];

  return (
    <section
      id="cara-kerja"
      className="relative flex h-screen flex-col overflow-hidden bg-black text-white"
    >
      {/* ===== EFEK PENCAHAYAAN ATAS (mirip About) ===== */}
      <motion.div
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[60%]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.4, ease: "easeOut" }}
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% 0%, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.04) 35%, transparent 70%)",
        }}
      />

      {/* ===== GRID PATTERN ===== */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)
          `,
          backgroundSize: "48px 48px",
          maskImage: "linear-gradient(to bottom, black 0%, black 40%, transparent 90%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 40%, transparent 90%)",
        }}
      />

      {/* ===== VIGNETTE OVERLAY ===== */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(0,0,0,0)_0%,_rgba(0,0,0,0.9)_90%)]" />

      <div className="relative z-10 mx-auto flex h-full w-full max-w-7xl flex-col px-6 pb-8 pt-28 sm:px-10 sm:pt-32">
        
        {/* ===== HEADER (Compact) ===== */}
        <div className="mb-10 grid shrink-0 grid-cols-1 gap-6 md:grid-cols-12 md:gap-12 lg:mb-14">
          
          {/* Kiri: Judul */}
          <motion.h2
            className="text-3xl font-normal leading-[1.05] tracking-tight text-white sm:text-4xl md:col-span-7 md:text-5xl lg:text-6xl"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            variants={headerLeft}
          >
            We are setting up a search engine <br />
            <span className="text-white/40">Intelligence.</span>
          </motion.h2>

          {/* Kanan: Deskripsi */}
          <motion.div
            className="flex flex-col items-start gap-4 md:col-span-5 md:pt-2"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            variants={headerRight}
          >
            {/* Area teks — tinggi FIXED agar tombol tidak geser */}
            <div className="flex h-[130px] w-full flex-col justify-start sm:h-[120px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeIndex}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className="flex flex-col gap-3"
                >
                  <span className="text-[10px] font-medium uppercase tracking-[0.25em] text-white/40 sm:text-xs">
                    {active.num} — {active.title}
                  </span>
                  <p className="text-xs leading-relaxed text-white/60 sm:text-sm">
                    {active.desc}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Tombol */}
            <Link
              href="/register"
              className="group inline-flex items-center gap-2 rounded-[10px] bg-white px-6 py-3 text-xs font-medium text-black transition-all hover:bg-gray-200 sm:text-sm"
            >
              Explore More
              <ArrowRight
                size={14}
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>
          </motion.div>
        </div>

        {/* ===== GALLERY 4 KARTU ===== */}
        <motion.div
          className="flex min-h-0 flex-1 items-center justify-center"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
          variants={cardContainer}
        >
          <div className="grid w-full grid-cols-4 items-center gap-3 sm:gap-4 lg:gap-5">
            {langkah.map((item, index) => {
              const isActive = index === activeIndex;

              return (
                <motion.button
                  key={item.num}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  onMouseEnter={() => setActiveIndex(index)}
                  className="group relative flex cursor-pointer flex-col items-center justify-center"
                  variants={cardItem}
                  animate={{
                    height: isActive ? "min(52vh, 460px)" : "min(38vh, 340px)",
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 220,
                    damping: 28,
                  }}
                >
                  {/* Teks Atas — hanya aktif */}
                  <AnimatePresence>
                    {isActive && (
                      <motion.div
                        className="absolute left-0 right-0 text-center"
                        style={{ top: "-28px" }}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 8 }}
                        transition={{ duration: 0.3 }}
                      >
                        <p className="text-[9px] font-medium uppercase tracking-[0.25em] text-white/60 sm:text-[10px]">
                          {item.num}. {item.title}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Card Image */}
                  <div
                    className={`relative h-full w-full overflow-hidden transition-all duration-500 ${
                      isActive
                        ? "shadow-[0_20px_60px_rgba(0,0,0,0.6)]"
                        : "opacity-60 grayscale"
                    }`}
                  >
                    <img
                      src={item.image}
                      alt={item.title}
                      className={`h-full w-full object-cover transition-all duration-700 ${
                        isActive ? "grayscale" : "grayscale brightness-75"
                      } group-hover:scale-[1.02]`}
                    />
                    {!isActive && (
                      <div className="absolute inset-0 bg-black/30" />
                    )}
                  </div>

                  {/* Teks Bawah — hanya aktif */}
                  <AnimatePresence>
                    {isActive && (
                      <motion.div
                        className="absolute left-0 right-0 text-center"
                        style={{ bottom: "-44px" }}
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.3 }}
                      >
                        <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white sm:text-[10px]">
                          {item.subtitle}
                        </p>
                        <p className="mt-1 text-[8px] uppercase tracking-[0.2em] text-white/40 sm:text-[9px]">
                          {item.location}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.button>
              );
            })}
          </div>
        </motion.div>
      </div>
    </section>
  );
}