/* eslint-disable @next/next/no-img-element -- captured to an image with html-to-image */
import { forwardRef } from "react";
import "@fontsource-variable/noto-sans-malayalam";
import "@fontsource/noto-sans-tamil/600.css";
import { POSTER_FORMATS, type Occasion, type PosterFormat, type PosterMotif } from "@/lib/holiday-posters";

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/**
 * The standard Sanchari greeting poster, drawn at Instagram's full size (1080 wide) so it can be
 * saved as an image: a member's photo, the festival's mark, the greeting and the group's sign-off.
 */
export const HolidayPoster = forwardRef<HTMLDivElement, {
  occasion: Occasion;
  format: PosterFormat;
  photo: string | null;
  headline: string;
  line: string;
  showNative: boolean;
  year: number;
}>(function HolidayPoster({ occasion, format, photo, headline, line, showNative, year }, ref) {
  const { w, h } = POSTER_FORMATS[format];
  const story = format === "story";
  const native = showNative ? occasion.native : undefined;
  const size = headline.length > 22 ? 96 : headline.length > 16 ? 112 : 128;
  return (
    <div
      ref={ref}
      style={{ width: w, height: h, position: "relative", overflow: "hidden", background: "#0b1613", color: "#f3ebdd", fontFamily: "'Archivo Variable', Archivo, Arial, sans-serif" }}
    >
      {photo ? <img src={photo} alt="" crossOrigin="anonymous" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} /> : null}
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(6,14,12,.72) 0%, rgba(6,14,12,.10) 22%, rgba(6,14,12,.05) 40%, rgba(6,14,12,.78) 66%, rgba(6,14,12,.96) 100%)" }} />
      <div style={{ position: "absolute", inset: 28, border: "2px solid rgba(243,235,221,.28)", borderRadius: 36 }} />

      <div style={{ position: "absolute", top: story ? 110 : 72, left: 80, right: 80, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <img src="/calendar/logo-cream.svg" alt="Sanchari Chennai" style={{ height: 118, width: "auto" }} />
        <div style={{ textAlign: "center", border: `3px solid ${occasion.accent}`, borderRadius: 999, padding: "14px 28px", fontWeight: 800, fontSize: 30, letterSpacing: 4, color: "#f3ebdd", background: "rgba(6,14,12,.45)" }}>
          {occasion.day} {MONTHS[occasion.month - 1]} {year}
        </div>
      </div>

      <div style={{ position: "absolute", left: 80, right: 80, bottom: story ? 250 : 150, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        <Motif motif={occasion.motif} accent={occasion.accent} />
        <p style={{ margin: "34px 0 0", fontSize: 28, fontWeight: 800, letterSpacing: 10, color: occasion.accent, textTransform: "uppercase" }}>{occasion.name.replace(/\s*\(.*\)$/, "")}</p>
        <h1 style={{ margin: "18px 0 0", fontSize: size, lineHeight: 0.98, fontWeight: 850, fontStretch: "118%", letterSpacing: -1, textShadow: "0 6px 30px rgba(0,0,0,.45)" }}>{headline}</h1>
        {native ? (
          <p style={{ margin: "28px 0 0", fontSize: native.text.length > 22 ? 46 : 60, fontWeight: 700, color: occasion.accent, fontFamily: native.script === "ml" ? "'Noto Sans Malayalam Variable', sans-serif" : "'Noto Sans Tamil', sans-serif", lineHeight: 1.3 }}>
            {native.text}
          </p>
        ) : null}
        <p style={{ margin: "30px 0 0", maxWidth: 820, fontSize: 36, lineHeight: 1.45, color: "rgba(243,235,221,.9)" }}>{line}</p>
      </div>

      <div style={{ position: "absolute", left: 80, right: 80, bottom: story ? 130 : 68, display: "flex", justifyContent: "space-between", fontSize: 24, fontWeight: 700, letterSpacing: 5, color: "rgba(243,235,221,.75)" }}>
        <span>TRAVEL WITH NATURE</span>
        <span>@SANCHARI.CHENNAI</span>
      </div>
    </div>
  );
});

/** Each festival's mark, drawn in its accent colour. */
function Motif({ motif, accent }: { motif: PosterMotif; accent: string }) {
  const common = { width: 170, height: 170, viewBox: "0 0 100 100", fill: "none", stroke: accent, strokeWidth: 2.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (motif) {
    case "pookalam":
      return (
        <svg {...common}>
          {Array.from({ length: 16 }, (_, i) => <ellipse key={`o${i}`} cx="50" cy="16" rx="5" ry="11" transform={`rotate(${i * 22.5} 50 50)`} fill={accent} fillOpacity=".25" />)}
          {Array.from({ length: 10 }, (_, i) => <ellipse key={`i${i}`} cx="50" cy="32" rx="4" ry="8" transform={`rotate(${i * 36} 50 50)`} fill="#e8603f" fillOpacity=".55" stroke="#e8603f" />)}
          <circle cx="50" cy="50" r="9" fill={accent} />
        </svg>
      );
    case "tricolour":
      return (
        <svg {...common} viewBox="0 0 100 70" height={120}>
          <rect x="6" y="6" width="88" height="17" rx="8" fill="#ff9933" stroke="none" />
          <rect x="6" y="27" width="88" height="17" rx="8" fill="#f3ebdd" stroke="none" />
          <rect x="6" y="48" width="88" height="17" rx="8" fill="#138808" stroke="none" />
          <circle cx="50" cy="35.5" r="6.5" stroke="#1d3a8a" strokeWidth="1.6" />
          {Array.from({ length: 12 }, (_, i) => <line key={i} x1="50" y1="35.5" x2="50" y2="29.5" stroke="#1d3a8a" strokeWidth=".8" transform={`rotate(${i * 30} 50 35.5)`} />)}
        </svg>
      );
    case "lamp":
      return (
        <svg {...common}>
          <path d="M50 18c7 9 9 15 9 20a9 9 0 0 1-18 0c0-5 2-11 9-20z" fill={accent} fillOpacity=".9" />
          <path d="M50 30c3 4 4 7 4 9a4 4 0 0 1-8 0c0-2 1-5 4-9z" fill="#fff4c8" stroke="none" />
          <path d="M16 56h68c-3 14-17 24-34 24S19 70 16 56z" fill={accent} fillOpacity=".3" />
          <path d="M30 86h40" />
          {[22, 78].map((x) => <circle key={x} cx={x} cy="40" r="1.8" fill={accent} />)}
        </svg>
      );
    case "star":
      return (
        <svg {...common}>
          <path d="M50 10l8 28 28 4-22 16 8 30-22-18-22 18 8-30-22-16 28-4z" fill={accent} fillOpacity=".3" />
          {[[50, 2, 50, 6], [8, 50, 4, 50], [92, 50, 96, 50]].map(([a, b, c, d], i) => <line key={i} x1={a} y1={b} x2={c} y2={d} />)}
        </svg>
      );
    case "crescent":
      return (
        <svg {...common}>
          <path d="M62 14a38 38 0 1 0 22 58A30 30 0 1 1 62 14z" fill={accent} fillOpacity=".3" />
          <path d="M74 28l3 8 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill={accent} />
        </svg>
      );
    case "kolam":
      return (
        <svg {...common}>
          {[26, 50, 74].flatMap((x) => [26, 50, 74].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.6" fill={accent} stroke="none" />))}
          <path d="M50 14c14 0 22 22 36 36-14 14-22 36-36 36S28 64 14 50c14-14 22-36 36-36z" />
          <path d="M50 30c8 0 12 12 20 20-8 8-12 20-20 20s-12-12-20-20c8-8 12-20 20-20z" fill={accent} fillOpacity=".2" />
        </svg>
      );
    case "leaf":
      return (
        <svg {...common}>
          <path d="M50 88C22 70 18 38 50 12c32 26 28 58 0 76z" fill={accent} fillOpacity=".25" />
          <path d="M50 88V24M50 44l-12-8M50 58l14-10M50 72l-14-10" />
        </svg>
      );
    case "sun":
      return (
        <svg {...common}>
          <circle cx="50" cy="50" r="17" fill={accent} fillOpacity=".35" />
          {Array.from({ length: 12 }, (_, i) => <line key={i} x1="50" y1="12" x2="50" y2="24" transform={`rotate(${i * 30} 50 50)`} />)}
        </svg>
      );
  }
}
