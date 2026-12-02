"use client";

import { useEffect, useState, useCallback } from "react";

type Tick = {
  index: number;
  ratio: number;
  active: boolean;
  type: "heading" | "paragraph" | "list" | "other";
  label: string;
};

export default function ReaderLineIndicator({
  contentRef,
}: {
  contentRef: React.RefObject<HTMLDivElement | null>;
}) {
  const [ticks, setTicks] = useState<Tick[]>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [trackHeight, setTrackHeight] = useState(0);

  const computeTicks = useCallback(() => {
    const content = contentRef.current;
    if (!content) return;

    const scrollTop = content.scrollTop;
    const totalH = content.scrollHeight;
    const viewportTop = scrollTop;
    const viewportBottom = scrollTop + content.clientHeight;

    const containerRect = content.getBoundingClientRect();

    // Scan top-level block elements
    const selector =
      "h1, h2, h3, h4, h5, h6, p, ul, ol, blockquote, pre, table, hr, div[data-pdf-page]";
    const elements = Array.from(
      content.querySelectorAll(selector)
    ) as HTMLElement[];

    // Filter hanya elemen top-level (bukan nested)
    const topLevel = elements.filter((el) => {
      // Skip kalau ada parent yang match selector yang sama di dalam content
      let p = el.parentElement;
      while (p && p !== content) {
        if (p.matches(selector)) return false;
        p = p.parentElement;
      }
      return true;
    });

    const next: Tick[] = [];
    let activeIdx: number | null = null;
    let activeDist = Infinity;

    topLevel.forEach((el, i) => {
      const rect = el.getBoundingClientRect();
      const docTop = rect.top - containerRect.top + scrollTop;
      const ratio = totalH > 0 ? docTop / totalH : 0;

      const tag = el.tagName.toLowerCase();
      let type: Tick["type"] = "other";
      if (tag.match(/^h[1-6]$/)) type = "heading";
      else if (tag === "p") type = "paragraph";
      else if (tag === "ul" || tag === "ol") type = "list";

      // Label untuk tooltip
      const text = (el.textContent || "").trim().slice(0, 60);

      next.push({
        index: i,
        ratio: Math.max(0, Math.min(1, ratio)),
        active: false,
        type,
        label: text,
      });

      // Cari elemen aktif = yang top-nya paling dekat dengan viewport top
      if (rect.top >= containerRect.top - 20 && rect.top <= viewportBottom) {
        const dist = Math.abs(rect.top - containerRect.top);
        if (dist < activeDist) {
          activeDist = dist;
          activeIdx = i;
        }
      }
    });

    if (activeIdx === null && next.length > 0) activeIdx = 0;

    next.forEach((t) => {
      t.active = t.index === activeIdx;
    });

    setTicks(next);
    setActiveIndex(activeIdx);
    setTrackHeight(totalH);
  }, [contentRef]);

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;

    computeTicks();

    const onScroll = () => computeTicks();
    const onResize = () => computeTicks();

    content.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    // Recompute after content loaded
    const interval = setInterval(computeTicks, 400);

    return () => {
      content.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      clearInterval(interval);
    };
  }, [contentRef, computeTicks]);

  const handleClick = (index: number) => {
    const content = contentRef.current;
    if (!content) return;

    const selector =
      "h1, h2, h3, h4, h5, h6, p, ul, ol, blockquote, pre, table, hr, div[data-pdf-page]";
    const elements = Array.from(
      content.querySelectorAll(selector)
    ) as HTMLElement[];
    const topLevel = elements.filter((el) => {
      let p = el.parentElement;
      while (p && p !== content) {
        if (p.matches(selector)) return false;
        p = p.parentElement;
      }
      return true;
    });

    const target = topLevel[index];
    if (!target) return;

    const containerRect = content.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const targetTop =
      targetRect.top - containerRect.top + content.scrollTop - 16;

    content.scrollTo({ top: targetTop, behavior: "smooth" });
  };

  if (ticks.length === 0) return null;

  // Sampel tick kalau kepanjangan
  const step = Math.max(1, Math.ceil(ticks.length / 120));
  const visible = ticks.filter(
    (t) => t.active || t.index % step === 0
  );

  const activeRatio = ticks.find((t) => t.active)?.ratio ?? 0;

  return (
    <div className="reader-line-indicator">
      <div className="reader-line-track">
        {visible.map((t) => {
          const isActive = t.active;
          const isHovered = hoverIndex === t.index;

          return (
            <button
              key={t.index}
              type="button"
              onMouseEnter={() => setHoverIndex(t.index)}
              onMouseLeave={() => setHoverIndex(null)}
              onClick={() => handleClick(t.index)}
              className={`reader-line-tick reader-line-tick--${t.type} ${
                isActive ? "active" : ""
              }`}
              style={{
                top: `${t.ratio * 100}%`,
                transform: "translateY(-50%)",
              }}
              aria-label={`Line ${t.index + 1}`}
            >
              <span className="reader-tick-bar" />
              {isHovered && (
                <span className="reader-line-tooltip">
                  {t.type === "heading" && "▸ "}
                  {t.label || `Line ${t.index + 1}`}
                </span>
              )}
            </button>
          );
        })}

        {activeIndex !== null && (
          <span
            className="reader-line-pill"
            style={{ top: `${activeRatio * 100}%` }}
          />
        )}
      </div>

      {activeIndex !== null && (
        <div className="reader-line-badge">{activeIndex + 1}</div>
      )}
    </div>
  );
}