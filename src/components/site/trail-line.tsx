"use client";

import { useEffect, useRef, useState } from "react";

/*
 * A walking trail that winds down every page behind the content: a faint dashed route the whole
 * way, drawn in gold as you scroll, with milestones that light up as the line reaches them.
 */
export function TrailLine() {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = box.current?.parentElement;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.scrollHeight });
    const onScroll = () => {
      const top = el.getBoundingClientRect().top + window.scrollY;
      const reach = window.scrollY + window.innerHeight * 0.75 - top;
      setProgress(Math.max(0, Math.min(1, reach / Math.max(1, el.scrollHeight))));
    };
    measure();
    onScroll();
    const ro = new ResizeObserver(() => {
      measure();
      onScroll();
    });
    ro.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const { w, h } = size;
  const legs = Math.max(2, Math.round(h / 520));
  const points = Array.from({ length: legs + 1 }, (_, i) => {
    // Swing from side to side, never quite the same, like a path up a hill.
    const side = i % 2 === 0 ? 0.12 + ((i * 37) % 9) / 100 : 0.84 - ((i * 53) % 11) / 100;
    return { x: w * side, y: (h * i) / legs };
  });
  const d = points.reduce((path, p, i) => {
    if (i === 0) return `M ${p.x} ${p.y}`;
    const prev = points[i - 1];
    const midY = (prev.y + p.y) / 2;
    return `${path} C ${prev.x} ${midY}, ${p.x} ${midY}, ${p.x} ${p.y}`;
  }, "");

  return (
    <div ref={box} aria-hidden="true" className="trail-line">
      {w > 0 && h > 0 ? (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none">
          <path d={d} stroke="rgba(243,235,221,.16)" strokeWidth="2" strokeDasharray="2 10" strokeLinecap="round" />
          <path d={d} pathLength={1} stroke="rgba(216,201,104,.4)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset={1 - progress} style={{ transition: "stroke-dashoffset .25s linear" }} />
          {points.slice(1, -1).map((p, i) => {
            const lit = p.y / h <= progress;
            return (
              <g key={i} style={{ transition: "opacity .4s" }} opacity={lit ? 1 : 0.35}>
                <circle cx={p.x} cy={p.y} r="9" stroke={lit ? "rgba(216,201,104,.75)" : "rgba(243,235,221,.25)"} strokeWidth="1.5" />
                <circle cx={p.x} cy={p.y} r="3.5" fill={lit ? "#d8c968" : "rgba(243,235,221,.3)"} />
              </g>
            );
          })}
        </svg>
      ) : null}
    </div>
  );
}
