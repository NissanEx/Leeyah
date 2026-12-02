"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useRef, memo } from "react";

const team = [
  { num: "01", name: "Sandy Wiraabdy Pelong", role: "Full-Stack Engineer/Manager",
    photo: "/images/dev/sandy.jpeg" },
  { num: "02", name: "Garin Noval Arifki", role: "Backend Programer",
    photo: "/images/dev/garin.jpeg" },
  { num: "03", name: "ikhsan nur ramadan", role: "UI/UX Designer",
    photo: "/images/dev/isun.jpeg" },
  { num: "04", name: "Daffa Firzatullah", role: "Game Developer",
    photo: "/images/dev/daffa.jpeg" },
];

const CARD_SPACING = 170;
const SCROLL_THRESHOLD = 30;        // turun dari 60
const LOCK_DURATION = 700;          // durasi animasi
const COOLDOWN_DURATION = 150;      // turun dari 400
const ACCUMULATOR_WINDOW = 120;     // window waktu kumpulkan delta (ms)    // deltaY di bawah ini = momentum, ignore

// ===== Komponen KIRI — memoized =====
const LeftContent = memo(function LeftContent() {
  return (
    <div className="relative hidden w-[32%] flex-col justify-center md:flex">
      {/* Big Number */}
      <motion.div
        className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 select-none"
        initial={{ opacity: 0, x: -80 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 2, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
      >
        <span className="text-[280px] font-black leading-none tracking-tighter text-white/[0.04]">
          04
        </span>
      </motion.div>

      <div className="relative">
        <motion.p
          className="mb-4 text-[10px] uppercase tracking-[0.3em] text-white/40"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.6 }}
        >
          The Most Undefetabale
        </motion.p>

        <motion.h2
          className="mb-8 text-5xl font-bold leading-none tracking-tight lg:text-6xl"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 0.8 }}
        >
          THE
          <br />
          <span className="relative inline-block">
            TEAM
            <motion.span
              className="absolute -bottom-1 left-0 h-[3px] bg-blue-600"
              initial={{ width: 0 }}
              animate={{ width: "100%" }}
              transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 1.6 }}
            />
          </span>
        </motion.h2>

        <motion.p
          className="max-w-xs text-xs leading-relaxed text-white/50 sm:text-sm"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 1.2 }}
        >
          A team of professionals who, day after day, make better what can be
          better, but never give up on themselves. And they don&apos;t brag
          about it.
        </motion.p>
      </div>
    </div>
  );
});

export function ContactSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = team[activeIndex];

  const activeIndexRef = useRef(0);
  const isLocked = useRef(false);
  const lockTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deltaAccumRef = useRef(0);
  const deltaResetTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

useEffect(() => {
  let accumulatedDelta = 0;
  let windowStart = 0;

  const lock = () => {
    isLocked.current = true;
    if (lockTimeoutRef.current) clearTimeout(lockTimeoutRef.current);
    lockTimeoutRef.current = setTimeout(() => {
      isLocked.current = false;
      accumulatedDelta = 0;
      windowStart = 0;
    }, LOCK_DURATION + COOLDOWN_DURATION);
  };

  const handleWheel = (e: WheelEvent) => {
    const threshold = window.innerWidth * 0.35;

    // Cursor di kiri → layout handle
    if (e.clientX <= threshold) return;

    // Cursor di kanan → block layout
    e.preventDefault();
    e.stopImmediatePropagation();

    if (isLocked.current) return;

    const now = performance.now();

    // Kalau gap antar event > window → reset accumulator
    if (now - windowStart > ACCUMULATOR_WINDOW) {
      accumulatedDelta = 0;
      windowStart = now;
    }

    accumulatedDelta += e.deltaY;

    // Trigger kalau akumulasi lewat threshold
    if (accumulatedDelta > SCROLL_THRESHOLD) {
      accumulatedDelta = 0;
      windowStart = 0;
      const current = activeIndexRef.current;
      if (current < team.length - 1) {
        setActiveIndex(current + 1);
        lock();
      }
    } else if (accumulatedDelta < -SCROLL_THRESHOLD) {
      accumulatedDelta = 0;
      windowStart = 0;
      const current = activeIndexRef.current;
      if (current > 0) {
        setActiveIndex(current - 1);
        lock();
      }
    }
  };

  window.addEventListener("wheel", handleWheel, {
    passive: false,
    capture: true,
  });

  return () => {
    window.removeEventListener("wheel", handleWheel, { capture: true });
    if (lockTimeoutRef.current) clearTimeout(lockTimeoutRef.current);
    if (deltaResetTimeoutRef.current) clearTimeout(deltaResetTimeoutRef.current);
  };
}, []);
  return (
    <section
      id="contact"
      className="relative flex h-screen flex-col overflow-hidden overscroll-contain bg-black text-white"
    >
      {/* Grid Pattern */}
      <motion.div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)
          `,
          backgroundSize: "48px 48px",
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.35 }}
        transition={{ duration: 1.6, ease: "easeOut" }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-[1400px] flex-1 gap-8 px-8 pt-16 sm:px-12">
        
        {/* KIRI — zone layout */}
        <LeftContent />

        {/* TENGAH — carousel */}
        <motion.div
          className="relative flex flex-1 items-center justify-center overflow-hidden"
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1], delay: 0.4 }}
        >
          {/* Gradient fade atas & bawah */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-32 bg-gradient-to-b from-black to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-32 bg-gradient-to-t from-black to-transparent" />

          {/* Container tinggi tetap */}
          <div
            className="relative flex items-center justify-center"
            style={{ width: 240, height: "70vh", maxHeight: 620 }}
          >
            {team.map((item, index) => {
              const offset = index - activeIndex;
              const isActive = offset === 0;
              const absOffset = Math.abs(offset);
              const visible = absOffset <= 2;

              const y = offset * CARD_SPACING;
              const opacity = !visible
                ? 0
                : isActive
                ? 1
                : Math.max(0.25, 1 - absOffset * 0.35);
              const scale = isActive ? 1 : 0.72;

              return (
                <motion.button
                  key={item.num}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  className="absolute cursor-pointer"
                  initial={false}
                  animate={{ y, opacity, scale, zIndex: 10 - absOffset }}
                  transition={{
                    y: { duration: 0.7, ease: [0.32, 0.72, 0, 1] },
                    opacity: { duration: 0.5, ease: "easeOut" },
                    scale: { duration: 0.7, ease: [0.32, 0.72, 0, 1] },
                  }}
                  style={{
                    width: 240,
                    height: 180,
                    pointerEvents: visible ? "auto" : "none",
                  }}
                >
                  {/* Panel biru — DI BELAKANG */}
                  <AnimatePresence>
                    {isActive && (
                      <motion.div
                        key="panel"
                        className="pointer-events-none absolute h-full w-full bg-blue-600"
                        style={{ top: 8, left: 8, zIndex: -1 }}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.35, ease: "easeOut" }}
                      />
                    )}
                  </AnimatePresence>

                  {/* Gambar — DI DEPAN */}
                  <div className="relative z-10 h-full w-full overflow-hidden bg-black">
                    <img
                      src={item.photo}
                      alt={item.name}
                      className={`h-full w-full object-cover transition-all duration-500 ${
                        isActive ? "grayscale-0" : "grayscale"
                      }`}
                      draggable={false}
                    />
                    {!isActive && (
                      <div className="absolute inset-0 bg-black/40" />
                    )}
                  </div>
                </motion.button>
              );
            })}
          </div>
        </motion.div>

        {/* KANAN — info member */}
        <motion.div
          className="relative hidden w-[28%] flex-col justify-center md:flex"
          initial={{ opacity: 0, x: 80 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1], delay: 0.6 }}
        >
          <div className="relative">
            {/* Garis dekoratif */}
            <div className="absolute -right-8 top-0 flex flex-col items-center gap-2">
              <div className="h-6 w-px bg-white/40" />
              <div className="h-6 w-px bg-white/20" />
            </div>

            <div className="relative h-[100px]">
              {team.map((item, index) => {
                const isActive = index === activeIndex;
                return (
                  <motion.div
                    key={item.num}
                    className="absolute inset-0"
                    initial={false}
                    animate={{
                      opacity: isActive ? 1 : 0,
                      x: isActive ? 0 : 20,
                    }}
                    transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
                    style={{ pointerEvents: isActive ? "auto" : "none" }}
                  >
                    <h3 className="mb-3 text-2xl font-bold uppercase leading-tight tracking-tight lg:text-3xl">
                      {item.name.split(" ")[0]}
                      <br />
                      {item.name.split(" ").slice(1).join(" ")}
                    </h3>
                    <p className="text-xs uppercase tracking-[0.2em] text-white/40">
                      {item.role}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Navigasi nomor */}
      <motion.div
        className="relative z-10 flex shrink-0 items-center justify-between px-8 pb-8 pt-4 sm:px-12"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 1.4 }}
      >
        <div className="flex items-center gap-3 text-[9px] uppercase tracking-widest text-white/40 md:hidden">
          <span>{active.name}</span>
        </div>

        <div className="ml-auto flex items-center gap-3 sm:gap-5">
          {team.map((item, index) => (
            <button
              key={item.num}
              type="button"
              onClick={() => setActiveIndex(index)}
              className={`text-[10px] font-medium tracking-widest transition-colors sm:text-xs ${
                index === activeIndex
                  ? "bg-blue-600 px-2 py-1 text-white"
                  : "text-white/40 hover:text-white"
              }`}
            >
              {item.num}
            </button>
          ))}
        </div>
      </motion.div>
    </section>
  );
}