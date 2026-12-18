"use client";

import { useEffect, useState } from "react";

/** Days, hours and minutes to a trip's start, ticking once a minute. */
export function Countdown({ to }: { to: string }) {
  const target = new Date(to).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  const left = Math.max(0, target - (now ?? target - 0));
  const parts = now === null ? null : [Math.floor(left / 86_400_000), Math.floor((left / 3_600_000) % 24), Math.floor((left / 60_000) % 60)];
  return (
    <p className="flex items-end gap-3" aria-live="off">
      {(["days", "hours", "min"] as const).map((unit, i) => (
        <span key={unit} className="grid text-center">
          <span className="stretch-narrow min-w-[2ch] text-4xl font-black tabular-nums text-signal md:text-5xl">{parts ? String(parts[i]).padStart(i ? 2 : 1, "0") : "–"}</span>
          <span className="text-[11px] font-bold uppercase tracking-[.16em] text-lichen">{unit}</span>
        </span>
      ))}
    </p>
  );
}
