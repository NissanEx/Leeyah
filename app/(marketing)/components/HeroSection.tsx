"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

// Container dengan stagger (anak-anak muncul berurutan)
const container = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
      delayChildren: 0.2,
    },
  },
};

// Variasi untuk judul: fade + slide up + blur
const titleVariants = {
  hidden: { opacity: 0, y: 60, filter: "blur(10px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 1, ease: [0.25, 0.4, 0.25, 1] as const },
  },
};

// Variasi untuk elemen umum: fade + slide up
const itemVariants = {
  hidden: { opacity: 0, y: 40 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.8, ease: [0.25, 0.4, 0.25, 1] as const },
  },
};

export function HeroSection() {
  return (
    <section
      id="home"
      className="relative flex h-screen flex-col items-center justify-center overflow-hidden bg-black"
    >
      {/* ===== Background Image dengan Zoom-out Animation ===== */}
      <div className="absolute inset-0 z-0">
        <motion.img
          src="/images/bgin.jpg"
          alt="Scenic Landscape"
          className="h-full w-full object-cover object-center"
          initial={{ scale: 1.15, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.8, ease: "easeOut" }}
        />
        <div className="absolute inset-0 bg-black/40" />
      </div>

      {/* ===== Konten Utama (Tengah) ===== */}
      <motion.div
        className="relative z-10 flex flex-col items-center px-4 text-center"
        variants={container}
        initial="hidden"
        animate="visible"  
      >
        
        {/* Judul — 2 baris dengan animasi terpisah */}
        <h1 className="mb-6 max-w-4xl text-5xl font-light leading-[1.1] tracking-tight text-white sm:text-6xl md:text-7xl">
          <motion.span className="block" variants={titleVariants}>
           This is Leeyah 
          </motion.span>
          <motion.span
            className="block font-serif italic font-normal"
            variants={titleVariants}
          >AI's 
          </motion.span>
        </h1>

        {/* Subjudul */}
        <motion.p
          className="mb-10 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg"
          variants={itemVariants}
        >
          Reference search and research management tools.
        </motion.p>

        {/* Tombol */}
        <motion.div variants={itemVariants}>
          <Link
            href="/register"
            className="group inline-flex items-center gap-2 rounded-[10px] bg-white px-8 py-4 text-sm font-medium text-black transition-all hover:bg-gray-200 hover:scale-105 sm:text-base"
          >
            Start a project
            <ArrowRight
              size={18}
              className="transition-transform group-hover:translate-x-1"
            />
          </Link>
        </motion.div>
      </motion.div>

      {/* ===== Logo Partner di Bawah ===== */}
      <motion.div
        className="absolute bottom-8 left-0 right-0 z-10 px-6 sm:px-10"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 1.5, ease: "easeOut" }}
      >
        <div className="flex flex-wrap items-center justify-center gap-10 opacity-80 sm:gap-16 md:justify-center md:gap-24">
          
          {/* Google */}
          <motion.div
            className="flex items-center gap-2 text-white"
            whileHover={{ scale: 1.1 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <img 
              src="/google.svg" 
              alt="Google" 
              className="h-6 w-6 object-contain" 
            />
            <span className="text-base font-semibold tracking-tight sm:text-lg">Google</span>
          </motion.div>

          {/* Crossref */}
          <motion.div
            className="flex items-center gap-2 text-white"
            whileHover={{ scale: 1.1 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <img 
              src="/crossref.svg" 
              alt="Crossref" 
              className="h-6 w-auto object-contain" 
            />
            <span className="text-base font-semibold tracking-tight sm:text-lg">Crossref</span>
          </motion.div>

          {/* Wikipedia */}
          <motion.div
            className="flex items-center gap-2 text-white"
            whileHover={{ scale: 1.1 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <img 
              src="/Wikipedia_logo_(svg).svg.webp" 
              alt="Wikipedia" 
              className="h-6 w-auto object-contain" 
            />
            <span className="text-base font-semibold tracking-tight sm:text-lg">Wikipedia</span>
          </motion.div>

        </div>
      </motion.div>
    </section>
  );
}