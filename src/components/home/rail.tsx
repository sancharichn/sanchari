"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import s from "./home.module.css";

/**
 * A titled row you swipe sideways (or scroll with the arrows on a computer). Children are the cards;
 * each is wrapped in a list item so screen readers hear how many there are.
 */
export function Rail({
  id,
  title,
  href,
  linkLabel,
  children,
}: {
  id: string;
  title: string;
  href?: string;
  linkLabel?: string;
  children: React.ReactNode[];
}) {
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  }, []);
  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [update]);
  const move = (by: 1 | -1) => track.current?.scrollBy({ left: by * track.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <section className={s.rail} aria-labelledby={`${id}-heading`}>
      <header className={s.railHead}>
        <h2 id={`${id}-heading`}>{title}</h2>
        <div className={s.railTools}>
          {href && linkLabel ? (
            <Link href={href} className={s.railLink}>
              {linkLabel}
            </Link>
          ) : null}
          {edges.start && edges.end ? null : (
            <span className={s.railArrows}>
              <button type="button" onClick={() => move(-1)} disabled={edges.start} aria-label={`Scroll ${title} back`}>
                <ChevronLeft className="size-5" aria-hidden="true" />
              </button>
              <button type="button" onClick={() => move(1)} disabled={edges.end} aria-label={`Scroll ${title} forward`}>
                <ChevronRight className="size-5" aria-hidden="true" />
              </button>
            </span>
          )}
        </div>
      </header>
      <ul ref={track} className={s.railTrack} onScroll={update}>
        {children.map((child, i) => (
          <li key={i}>{child}</li>
        ))}
      </ul>
    </section>
  );
}
