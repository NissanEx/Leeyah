"use client";

import { useEffect, useState } from "react";

type Props = {
  text: string;
  /** Kecepatan ngetik per karakter (ms) */
  speed?: number;
  /** Jeda awal sebelum mulai ngetik (ms) */
  startDelay?: number;
  /** Tampilkan cursor berkedip */
  showCursor?: boolean;
  className?: string;
  /** Callback saat selesai ngetik */
  onComplete?: () => void;
};

export default function TypewriterText({
  text,
  speed = 12,
  startDelay = 100,
  showCursor = true,
  className = "",
  onComplete,
}: Props) {
  const [displayed, setDisplayed] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    setDisplayed("");
    setDone(false);

    let index = 0;
    let timeout: NodeJS.Timeout;
    let startTimeout: NodeJS.Timeout;

    const typeNext = () => {
      if (index >= text.length) {
        setDone(true);
        onComplete?.();
        return;
      }

      /* Ketik dalam grup 2-3 karakter sekaligus untuk feel lebih smooth */
      const chunk = text.slice(index, index + 2);
      setDisplayed((prev) => prev + chunk);
      index += 2;

      /* Kalau karakter berikutnya adalah newline, jeda sebentar */
      if (text[index] === "\n") {
        timeout = setTimeout(typeNext, speed * 4);
      } else if (
        text[index] === "." ||
        text[index] === "," ||
        text[index] === "!" ||
        text[index] === "?"
      ) {
        timeout = setTimeout(typeNext, speed * 6);
      } else {
        timeout = setTimeout(typeNext, speed);
      }
    };

    startTimeout = setTimeout(typeNext, startDelay);

    return () => {
      clearTimeout(timeout);
      clearTimeout(startTimeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, speed, startDelay]);

  return (
    <span className={className}>
      <span className="whitespace-pre-line">{displayed}</span>
      {showCursor && !done && (
        <span className="ml-0.5 inline-block h-[0.9em] w-[2px] animate-pulse bg-gray-700 align-middle" />
      )}
    </span>
  );
}