"use client";

import Link from "next/link";
import { motion, AnimatePresence, useInView } from "framer-motion";
import { ArrowRight, ArrowUp, Sparkles } from "lucide-react";
import { useState, useEffect, useRef } from "react";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.8, ease: [0.25, 0.4, 0.25, 1] as const },
  },
};

const container = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.12 },
  },
};

const conversation: { from: "user" | "ai"; text: string }[] = [
  { from: "user", text: "When my meeting note" },
  { from: "ai", text: "I'll summarize the key points, extract action items, and schedule follow-ups automatically." },
  { from: "user", text: "How does this work?" },
  { from: "ai", text: "It connects to your calendar, reads meeting transcripts, and uses AI to identify key moments." },
  { from: "user", text: "Is this recommended?" },
  { from: "ai", text: "Yes — teams using it report saving 5+ hours per week on meeting documentation." },
];

type Message = { id: number; from: "user" | "ai"; text: string; shown: number };

// ===== Tuning =====
const SMOOTH_EASE = [0.22, 1, 0.36, 1] as const;
const ENTRANCE_EASE = [0.16, 1, 0.3, 1] as const;
const BUBBLE_SPRING = { type: "spring", stiffness: 300, damping: 28 } as const;
const LAYOUT_SPRING = { type: "spring", stiffness: 220, damping: 30 } as const;

const USER_TYPE_MS = 70;
const AI_TYPE_MS = 26;
const THINK_MS = 1000;

const jitter = (ms: number, spread = 0.6) =>
  ms * (1 - spread / 2 + Math.random() * spread);
const isPunctuation = (ch: string) => /[,.!?—]/.test(ch);

const AI_BUBBLE =
  "flex max-w-[88%] gap-2.5 rounded-2xl rounded-tl-sm border border-white/15 bg-black/50 px-3.5 py-2.5 backdrop-blur-md";

export function AboutSection() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [panelText, setPanelText] = useState("");
  const [thinking, setThinking] = useState(false);
  const [isPulsing, setIsPulsing] = useState(false);

  const idRef = useRef(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const inView = useInView(cardRef, { once: true, amount: 0.5 });

  useEffect(() => {
    if (!inView) return;

    let cancelled = false;

    const pause = async (ms: number) => {
      await new Promise((r) => setTimeout(r, ms));
      if (cancelled) throw new Error("cancelled");
    };

    const playUser = async (text: string) => {
      await pause(jitter(500));

      for (let i = 1; i <= text.length; i++) {
        setPanelText(text.slice(0, i));
        const ch = text[i - 1];
        const base = jitter(USER_TYPE_MS);
        await pause(isPunctuation(ch) ? base * 4 : ch === " " ? base * 1.4 : base);
      }

      await pause(400);

      setIsPulsing(true);
      await pause(250);
      const id = ++idRef.current;
      setPanelText("");
      setMessages((prev) => [...prev, { id, from: "user", text, shown: text.length }]);
      await pause(300);
      setIsPulsing(false);
    };

    const playAi = async (text: string) => {
      await pause(300);

      setThinking(true);
      await pause(jitter(THINK_MS, 0.4));
      setThinking(false);

      const id = ++idRef.current;
      setMessages((prev) => [...prev, { id, from: "ai", text, shown: 0 }]);
      await pause(180);

      let shown = 0;
      while (shown < text.length) {
        shown = Math.min(text.length, shown + 1 + Math.floor(Math.random() * 3));
        const current = shown;
        setMessages((prev) =>
          prev.map((m) => (m.id === id ? { ...m, shown: current } : m))
        );
        await pause(isPunctuation(text[shown - 1]) ? 140 : jitter(AI_TYPE_MS));
      }
    };

    const run = async () => {
      try {
        await pause(800);
        for (const msg of conversation) {
          if (msg.from === "user") await playUser(msg.text);
          else await playAi(msg.text);
          await pause(jitter(600));
        }
      } catch (e) {
        if ((e as Error).message !== "cancelled") console.error(e);
      }
    };

    run();

    return () => {
      cancelled = true;
    };
  }, [inView]);

  return (
    <section
      id="about"
      className="relative flex h-screen flex-col overflow-hidden bg-black pt-24 text-white"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(255,255,255,0.05)_0%,_transparent_60%)]" />

      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 pb-6 sm:px-10">

        {/* HEADER */}
        <motion.div
          className="max-w-3xl shrink-0"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
          variants={container}
        >
          <motion.h2
            className="mb-5 text-3xl font-normal leading-[1.1] tracking-tight text-white sm:text-4xl md:text-5xl lg:text-6xl"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
            variants={fadeUp}
          >
            Find references and <br className="hidden sm:block" />
            add tools for yourself.
          </motion.h2>

          <motion.p
            className="mb-4 max-w-lg text-sm leading-relaxed sm:text-base"
            style={{ color: "rgba(255, 255, 255, 0.65)" }}
            variants={fadeUp}
          >
            Leeyah AI is a search engine that integrates human language to adapt to your needs and understand your commands.
          </motion.p>

          <motion.div variants={fadeUp}>
            <Link
              href="/register"
              className="group inline-flex items-center gap-2 text-sm font-medium text-white transition-colors hover:text-white/80"
            >
              Watch our launch video
              <ArrowRight
                size={16}
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>
          </motion.div>
        </motion.div>

        {/* IMAGE CARD */}
        <motion.div
          ref={cardRef}
          className="relative mt-8 min-h-0 flex-1 overflow-hidden rounded-[24px] border border-white/10"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 1, ease: [0.25, 0.4, 0.25, 1] }}
        >
          <img
            src="/images/bg.jpg"
            alt="About Visual"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />

          {/* ===== Container utama — absolute center + entrance animation ===== */}
          <motion.div
            className="absolute left-1/2 top-1/2 w-full max-w-md -translate-x-1/2 -translate-y-1/2"
            initial={{ opacity: 0, y: 40, scale: 0.92 }}
            animate={inView ? { opacity: 1, y: 0, scale: 1 } : {}}
            transition={{
              duration: 1.1,
              ease: ENTRANCE_EASE,
              delay: 0.4,
            }}
          >

            {/* ===== Bubble container — tumbuh ke atas panel + entrance ===== */}
            <motion.div
              className="absolute bottom-full left-0 right-0 flex max-h-[320px] flex-col justify-end gap-2.5 overflow-hidden pb-4"
              style={{
                maskImage: "linear-gradient(to bottom, transparent 0%, black 30%)",
                WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, black 30%)",
              }}
              initial={{ opacity: 0 }}
              animate={inView ? { opacity: 1 } : {}}
              transition={{ duration: 0.6, delay: 0.9 }}
            >
              {messages.map((msg, index) => {
                const age = messages.length - 1 - index;
                const isUser = msg.from === "user";

                return (
                  <motion.div
                    key={msg.id}
                    layout="position"
                    initial={{ opacity: 0, y: 14, scale: 0.94 }}
                    animate={{
                      opacity: Math.max(0.25, 1 - age * 0.22),
                      y: 0,
                      scale: 1,
                    }}
                    transition={{
                      default: BUBBLE_SPRING,
                      layout: LAYOUT_SPRING,
                      opacity: { duration: 0.4 },
                    }}
                    style={{ originX: isUser ? 1 : 0, originY: 1 }}
                    className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    {isUser ? (
                      <div className="max-w-[85%] rounded-2xl rounded-tr-sm border border-white/15 bg-white/15 px-3.5 py-2 backdrop-blur-md">
                        <p className="text-xs text-white sm:text-sm">{msg.text}</p>
                      </div>
                    ) : (
                      <div className={AI_BUBBLE}>
                        <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10">
                          <Sparkles size={11} className="text-white" />
                        </div>
                        <p className="flex-1 text-xs leading-relaxed text-white/90 sm:text-sm">
                          {msg.text.slice(0, msg.shown)}
                          <span className="opacity-0" aria-hidden>
                            {msg.text.slice(msg.shown)}
                          </span>
                        </p>
                      </div>
                    )}
                  </motion.div>
                );
              })}

              {/* Indikator "berpikir" */}
              <AnimatePresence mode="popLayout">
                {thinking && (
                  <motion.div
                    key="thinking"
                    layout="position"
                    initial={{ opacity: 0, y: 14, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.18 } }}
                    transition={BUBBLE_SPRING}
                    style={{ originX: 0, originY: 1 }}
                    className="flex justify-start"
                  >
                    <div className="flex items-center gap-2.5 rounded-2xl rounded-tl-sm border border-white/15 bg-black/50 px-3.5 py-3 backdrop-blur-md">
                      <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10">
                        <Sparkles size={11} className="text-white" />
                      </div>
                      <div className="flex items-center gap-1">
                        {[0, 1, 2].map((i) => (
                          <motion.span
                            key={i}
                            className="h-1.5 w-1.5 rounded-full bg-white/70"
                            animate={{ y: [0, -3, 0], opacity: [0.4, 1, 0.4] }}
                            transition={{
                              duration: 0.9,
                              repeat: Infinity,
                              delay: i * 0.15,
                              ease: "easeInOut",
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* ===== Input Panel — entrance dengan blur-to-sharp ===== */}
            <motion.div
              className="rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md sm:p-6"
              initial={{ opacity: 0, y: 20, filter: "blur(10px)" }}
              animate={inView ? { opacity: 1, y: 0, filter: "blur(0px)" } : {}}
              transition={{
                duration: 1,
                ease: ENTRANCE_EASE,
                delay: 0.7,
              }}
            >
              <div className="mb-10 h-6">
                <AnimatePresence>
                  {panelText.length > 0 && (
                    <motion.p
                      key="panel-text"
                      className="text-sm text-white sm:text-base"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={{ opacity: 0, y: -14, filter: "blur(2px)" }}
                      transition={{ duration: 0.25, ease: SMOOTH_EASE }}
                    >
                      {panelText}
                      <motion.span
                        className="ml-0.5 inline-block h-4 w-[2px] bg-white align-middle"
                        animate={{ opacity: [1, 0] }}
                        transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut" }}
                      />
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  aria-label="Attach file"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4"
                  >
                    <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                  </svg>
                </button>

                <motion.button
                  type="button"
                  aria-label="Submit"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black"
                  animate={
                    isPulsing
                      ? {
                          scale: [1, 0.88, 1.08, 1],
                          boxShadow: [
                            "0 0 0 0 rgba(255,255,255,0.5)",
                            "0 0 0 0 rgba(255,255,255,0.5)",
                            "0 0 0 14px rgba(255,255,255,0)",
                            "0 0 0 14px rgba(255,255,255,0)",
                          ],
                        }
                      : { scale: 1, boxShadow: "0 0 0 0 rgba(255,255,255,0)" }
                  }
                  transition={
                    isPulsing
                      ? { duration: 0.6, times: [0, 0.25, 0.7, 1], ease: "easeOut" }
                      : { duration: 0.2 }
                  }
                >
                  <ArrowUp size={16} strokeWidth={2.5} />
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}