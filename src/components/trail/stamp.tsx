import type { TripKind } from "@prisma/client";

const INK: Record<TripKind, string> = { TREK: "#b2402a", STAY_BACK: "#2f5d50", DAY_TRIP: "#2b4a8a", MEETUP: "#7a5a1e", INTERNATIONAL: "#6a3d7a" };
const WORD: Record<TripKind, string> = { TREK: "TREK", STAY_BACK: "STAY-BACK", DAY_TRIP: "DAY TRIP", MEETUP: "MEETUP", INTERNATIONAL: "ABROAD" };
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/** One trip as a rubber stamp: round for treks and stays, oval for day trips, framed for abroad. */
export function TrailStamp({ place, kind, date, index }: { place: string; kind: TripKind; date: Date; index: number }) {
  const ink = INK[kind];
  const name = place.split(",")[0].trim().toUpperCase();
  const tilt = ((index * 37) % 17) - 8;
  const id = `arc-${index}`;
  const when = `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
  const shape = kind === "INTERNATIONAL" ? "frame" : kind === "DAY_TRIP" || kind === "MEETUP" ? "oval" : "round";
  return (
    <svg viewBox="0 0 160 160" role="img" aria-label={`${place}, ${when}`} style={{ transform: `rotate(${tilt}deg)` }} className="h-auto w-full">
      <g fill="none" stroke={ink} strokeWidth="3" opacity=".9">
        {shape === "round" ? (
          <>
            <circle cx="80" cy="80" r="70" />
            <circle cx="80" cy="80" r="50" strokeWidth="1.5" />
          </>
        ) : shape === "oval" ? (
          <>
            <ellipse cx="80" cy="80" rx="74" ry="52" />
            <ellipse cx="80" cy="80" rx="64" ry="42" strokeWidth="1.5" />
          </>
        ) : (
          <>
            <rect x="10" y="22" width="140" height="116" rx="10" />
            <rect x="18" y="30" width="124" height="100" rx="6" strokeWidth="1.5" strokeDasharray="4 3" />
          </>
        )}
      </g>
      <defs>
        <path id={id} d="M 22 80 a 58 58 0 1 1 116 0 a 58 58 0 1 1 -116 0" />
      </defs>
      {shape === "round" ? (
        <text fill={ink} fontSize="10" fontWeight="800" letterSpacing="2.2">
          <textPath href={`#${id}`} textLength="356" lengthAdjust="spacing">
            SANCHARI CHENNAI ★ {WORD[kind]} ★ TRAVEL WITH NATURE ★
          </textPath>
        </text>
      ) : (
        <text x="80" y={shape === "frame" ? 50 : 56} textAnchor="middle" fill={ink} fontSize="10" fontWeight="800" letterSpacing="2.5">
          {WORD[kind]}
        </text>
      )}
      <text x="80" y="86" textAnchor="middle" fill={ink} fontSize={shape === "round" ? (name.length > 9 ? 11 : 15) : name.length > 11 ? 13 : 17} fontWeight="900" letterSpacing="1">
        {name.length > (shape === "round" ? 13 : 16) ? `${name.slice(0, shape === "round" ? 12 : 15)}…` : name}
      </text>
      <text x="80" y="104" textAnchor="middle" fill={ink} fontSize={shape === "round" ? 9.5 : 11} fontWeight="700" letterSpacing="1.5">
        {when}
      </text>
      <path d={shape === "round" ? "M 56 112 h 48" : "M 44 114 h 72"} stroke={ink} strokeWidth="1.2" opacity=".6" />
    </svg>
  );
}
