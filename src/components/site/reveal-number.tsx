"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A quiet count-up, used only for small factual signals rather than decoration. The real number is
 * in the page from the start; it only counts up when it scrolls into view later, never showing 0.
 */
export function RevealNumber({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const node = ref.current;
    setShown(value);
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Already on screen: leave the number as it is.
    if (node.getBoundingClientRect().top < window.innerHeight) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      const start = performance.now();
      setShown(0);
      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / 700);
        setShown(Math.round(value * (1 - Math.pow(1 - progress, 3))));
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      observer.disconnect();
    }, { threshold: 0.6 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [value]);

  return <span ref={ref} className="tabular-nums">{shown}</span>;
}
