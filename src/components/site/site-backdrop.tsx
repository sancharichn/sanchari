"use client";

import { useEffect, useRef } from "react";

/*
 * The site's living background: a sky that follows the time in Chennai (dawn, day, dusk, a starry
 * night), with the Western Ghats drawn as slowly drifting ridgelines over it. It is drawn on one
 * canvas behind every page, kept dark enough for the site's light text, paused when the tab is
 * hidden, and still (redrawn once a minute) for people who prefer reduced motion.
 */

type RGB = [number, number, number];

// [hour, top of the sky, horizon]. Kept deep so cream text stays readable on any hour.
const SKY: Array<[number, RGB, RGB]> = [
  [0, [6, 10, 24], [14, 22, 44]],
  [5, [12, 16, 38], [52, 40, 70]],
  [6.3, [26, 34, 66], [150, 86, 82]],
  [8, [18, 50, 74], [92, 120, 122]],
  [12, [14, 52, 70], [64, 112, 118]],
  [16, [18, 48, 70], [96, 108, 104]],
  [17.8, [30, 32, 62], [170, 92, 60]],
  [19, [18, 18, 44], [86, 46, 70]],
  [20.5, [8, 12, 30], [22, 26, 52]],
  [24, [6, 10, 24], [14, 22, 44]],
];

// Each ridge: base height (share of the screen), roughness, colour by night/day, drift speed.
const RIDGES = [
  { base: 0.6, amp: 0.16, freq: 1.4, seed: 1.3, night: [20, 30, 52], day: [40, 74, 80], speed: 0.6, parallax: 0.02 },
  { base: 0.7, amp: 0.13, freq: 2.1, seed: 4.1, night: [14, 22, 38], day: [26, 54, 56], speed: 1, parallax: 0.04 },
  { base: 0.8, amp: 0.1, freq: 3.2, seed: 7.7, night: [8, 14, 22], day: [14, 32, 33], speed: 1.6, parallax: 0.07 },
] as const;

function chennaiHour(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(date);
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return h + m / 60;
}

const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const rgb = (c: readonly number[], a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

export function skyAt(hour: number): { top: RGB; horizon: RGB; night: number } {
  let i = 0;
  while (i < SKY.length - 2 && hour > SKY[i + 1][0]) i++;
  const [h0, t0, b0] = SKY[i];
  const [h1, t1, b1] = SKY[i + 1];
  const k = Math.min(1, Math.max(0, (hour - h0) / (h1 - h0)));
  // 1 at night, 0 in daylight, easing through dawn and dusk.
  const night = hour < 5 || hour > 20.5 ? 1 : hour < 7 ? (7 - hour) / 2 : hour > 18.5 ? (hour - 18.5) / 2 : 0;
  return { top: mix(t0, t1, k), horizon: mix(b0, b1, k), night: Math.min(1, Math.max(0, night)) };
}

/** Smooth, repeatable hills: a few sine waves stacked. */
function ridge(x: number, seed: number, freq: number, t: number) {
  const a = x * freq + seed + t;
  return Math.sin(a) * 0.5 + Math.sin(a * 2.17 + seed * 3.1) * 0.28 + Math.sin(a * 4.9 + seed) * 0.14 + Math.sin(a * 9.3 + seed * 0.7) * 0.06;
}

export function SiteBackdrop() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0, h = 0, raf = 0, timer = 0, last = 0;
    const stars = Array.from({ length: 140 }, (_, i) => ({ x: ((i * 9973) % 1000) / 1000, y: ((i * 6151) % 1000) / 1000 * 0.62, r: 0.5 + ((i * 31) % 10) / 10, p: i }));

    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      el!.width = Math.round(w * dpr);
      el!.height = Math.round(h * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw(now: number) {
      const hour = chennaiHour();
      const { top, horizon, night } = skyAt(hour);
      const t = now / 1000;
      const scroll = window.scrollY;

      const sky = ctx!.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, rgb(top));
      sky.addColorStop(0.72, rgb(horizon));
      sky.addColorStop(1, rgb(horizon));
      ctx!.fillStyle = sky;
      ctx!.fillRect(0, 0, w, h);

      if (night > 0) {
        for (const s of stars) {
          const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(s.p + t * 0.6));
          ctx!.fillStyle = `rgba(246,240,220,${(night * twinkle * 0.85).toFixed(3)})`;
          ctx!.fillRect(s.x * w, s.y * h - scroll * 0.01, s.r, s.r);
        }
      }

      // Sun by day, moon by night, crossing the sky with the hours.
      const dayPart = (((hour - 6) / 13) % 1 + 1) % 1;
      const nightPart = (((hour - 19) / 11) % 1 + 1) % 1;
      const p = night > 0.5 ? nightPart : dayPart;
      const cx = w * (0.12 + 0.76 * p);
      const cy = h * (0.62 - Math.sin(p * Math.PI) * 0.45) - scroll * 0.015;
      const glow = ctx!.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.22);
      const tint = night > 0.5 ? [200, 214, 240] : [255, 214, 150];
      glow.addColorStop(0, rgb(tint, night > 0.5 ? 0.16 : 0.22));
      glow.addColorStop(1, rgb(tint, 0));
      ctx!.fillStyle = glow;
      ctx!.fillRect(0, 0, w, h);

      // Phones are tall and narrow: fewer, gentler hills there.
      const wide = Math.max(0.4, Math.min(1, w / 1200));
      const gentle = Math.max(0.55, Math.min(1, w / h));
      // The Ghats: three silhouettes, each with a few contour lines, drifting at their own pace.
      RIDGES.forEach((r, layer) => {
        const colour = mix(r.day as unknown as RGB, r.night as unknown as RGB, night);
        const drift = t * 0.012 * r.speed;
        const lift = -scroll * r.parallax;
        const step = Math.max(6, w / 180);
        const yAt = (x: number, offset = 0) => h * (r.base + offset) - h * r.amp * gentle * (ridge(x / w, r.seed, r.freq * 3 * wide, drift) * 0.9 + 0.55) + lift;
        ctx!.beginPath();
        ctx!.moveTo(0, h);
        for (let x = 0; x <= w + step; x += step) ctx!.lineTo(x, yAt(x));
        ctx!.lineTo(w, h);
        ctx!.closePath();
        ctx!.fillStyle = rgb(colour);
        ctx!.fill();
        for (let c = 1; c <= 4; c++) {
          ctx!.beginPath();
          for (let x = 0; x <= w + step; x += step) {
            const y = yAt(x, c * 0.028) + h * 0.006 * ridge(x / w, r.seed + c, 9 * wide, drift * 2);
            if (x === 0) ctx!.moveTo(x, y);
            else ctx!.lineTo(x, y);
          }
          ctx!.strokeStyle = `rgba(216,201,104,${(0.13 - layer * 0.03 - c * 0.018).toFixed(3)})`;
          ctx!.lineWidth = 1;
          ctx!.stroke();
        }
        ctx!.beginPath();
        for (let x = 0; x <= w + step; x += step) (x === 0 ? ctx!.moveTo(x, yAt(x)) : ctx!.lineTo(x, yAt(x)));
        ctx!.strokeStyle = `rgba(222,240,236,${(0.22 - layer * 0.05).toFixed(3)})`;
        ctx!.lineWidth = 1.2;
        ctx!.stroke();
      });

      // A soft veil at the top keeps the header and headings crisp.
      const veil = ctx!.createLinearGradient(0, 0, 0, h);
      veil.addColorStop(0, "rgba(5,10,12,.45)");
      veil.addColorStop(0.5, "rgba(5,10,12,.12)");
      veil.addColorStop(1, "rgba(5,10,12,.35)");
      ctx!.fillStyle = veil;
      ctx!.fillRect(0, 0, w, h);
    }

    function frame(now: number) {
      // About 24 frames a second is plenty for drifting hills, and kinder to phones.
      if (now - last > 40) {
        draw(now);
        last = now;
      }
      raf = requestAnimationFrame(frame);
    }

    function start() {
      cancelAnimationFrame(raf);
      clearInterval(timer);
      draw(performance.now());
      if (document.hidden) return;
      if (still.matches) timer = window.setInterval(() => draw(performance.now()), 60_000);
      else raf = requestAnimationFrame(frame);
    }

    const onResize = () => {
      size();
      draw(performance.now());
    };
    const onScroll = () => {
      if (still.matches) draw(performance.now());
    };
    size();
    start();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", start);
    still.addEventListener("change", start);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(timer);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", start);
      still.removeEventListener("change", start);
    };
  }, []);

  return <canvas ref={canvas} aria-hidden="true" className="site-backdrop" />;
}
