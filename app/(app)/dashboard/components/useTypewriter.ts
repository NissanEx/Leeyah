"use client";

import { useEffect, useState } from "react";

type Options = {
  /** Kecepatan ngetik per karakter (ms) */
  typingSpeed?: number;
  /** Jeda setelah selesai ngetik sebelum hapus (ms) */
  pauseAfterTyping?: number;
  /** Kecepatan hapus per karakter (ms) */
  deletingSpeed?: number;
  /** Jeda sebelum ngetik kalimat berikutnya (ms) */
  pauseBeforeNext?: number;
  /** Loop terus-menerus */
  loop?: boolean;
};

export function useTypewriter(
  texts: string[],
  {
    typingSpeed = 55,
    pauseAfterTyping = 1800,
    deletingSpeed = 25,
    pauseBeforeNext = 400,
    loop = true,
  }: Options = {}
) {
  const [index, setIndex] = useState(0);
  const [display, setDisplay] = useState("");
  const [phase, setPhase] = useState<"typing" | "pausing" | "deleting">(
    "typing"
  );

  useEffect(() => {
    if (texts.length === 0) return;
    const fullText = texts[index];

    let timeout: NodeJS.Timeout;

    /* ===== TYPING ===== */
    if (phase === "typing") {
      if (display.length < fullText.length) {
        timeout = setTimeout(() => {
          setDisplay(fullText.slice(0, display.length + 1));
        }, typingSpeed);
      } else {
        timeout = setTimeout(() => {
          setPhase("pausing");
        }, pauseAfterTyping);
      }
    }

    /* ===== PAUSING (setelah selesai ngetik) ===== */
    else if (phase === "pausing") {
      timeout = setTimeout(() => {
        setPhase("deleting");
      }, pauseBeforeNext);
    }

    /* ===== DELETING ===== */
    else if (phase === "deleting") {
      if (display.length > 0) {
        timeout = setTimeout(() => {
          setDisplay(fullText.slice(0, display.length - 1));
        }, deletingSpeed);
      } else {
        /* Pindah ke kalimat berikutnya */
        const nextIndex = (index + 1) % texts.length;
        if (!loop && nextIndex === 0) return;
        setIndex(nextIndex);
        setPhase("typing");
      }
    }

    return () => clearTimeout(timeout);
  }, [
    display,
    phase,
    index,
    texts,
    typingSpeed,
    pauseAfterTyping,
    deletingSpeed,
    pauseBeforeNext,
    loop,
  ]);

  return { text: display, phase, index };
}