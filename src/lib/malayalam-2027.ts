/**
 * The Malayalam (Kollavarsham) side of the Sanchari 2027 calendar: Malayalam month and date,
 * the day's star (nakshatram) and Kerala Government holidays.
 *
 * Months begin on the day of the Sun's entry into the sign (sankramam) if it happens before
 * 3/5 of the daytime has passed, otherwise the next day. The star is the one at sunrise in
 * Thiruvananthapuram. Worked out with the Swiss Ephemeris (Lahiri ayanamsa) and checked
 * day by day against a published 2027 Malayalam calendar (see the tests).
 */
import { WEEKDAYS, daysInMonth, iso, weekday, type Day } from "./calendar-2027";

export const ML_MONTHS = [
  "മേടം",
  "ഇടവം",
  "മിഥുനം",
  "കർക്കടകം",
  "ചിങ്ങം",
  "കന്നി",
  "തുലാം",
  "വൃശ്ചികം",
  "ധനു",
  "മകരം",
  "കുംഭം",
  "മീനം",
];
export const ML_STARS = [
  "അശ്വതി",
  "ഭരണി",
  "കാർത്തിക",
  "രോഹിണി",
  "മകയിരം",
  "തിരുവാതിര",
  "പുണർതം",
  "പൂയം",
  "ആയില്യം",
  "മകം",
  "പൂരം",
  "ഉത്രം",
  "അത്തം",
  "ചിത്തിര",
  "ചോതി",
  "വിശാഖം",
  "അനിഴം",
  "തൃക്കേട്ട",
  "മൂലം",
  "പൂരാടം",
  "ഉത്രാടം",
  "തിരുവോണം",
  "അവിട്ടം",
  "ചതയം",
  "പൂരുരുട്ടാതി",
  "ഉത്രട്ടാതി",
  "രേവതി",
];

/** First day of each Malayalam month touching 2027: [date, month index into ML_MONTHS, Kollavarsham year]. */
const MONTH_STARTS: Array<[string, number, number]> = [
  ["2026-12-16", 8, 1202],
  ["2027-01-15", 9, 1202],
  ["2027-02-13", 10, 1202],
  ["2027-03-15", 11, 1202],
  ["2027-04-15", 0, 1202],
  ["2027-05-15", 1, 1202],
  ["2027-06-16", 2, 1202],
  ["2027-07-17", 3, 1202],
  ["2027-08-18", 4, 1203],
  ["2027-09-18", 5, 1203],
  ["2027-10-18", 6, 1203],
  ["2027-11-17", 7, 1203],
  ["2027-12-17", 8, 1203],
];

/** Star index (into ML_STARS) for each day of 2027, 1 January first. */
const STARS_2027 = [
  13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 23, 24, 25, 26, 0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17,
  17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
  22, 22, 23, 24, 25, 26, 0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 20, 21, 22, 23, 24, 25,
  26, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 0, 1, 2, 3, 4,
  5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 22, 23, 24, 25, 26, 0, 1, 2, 3, 5, 6, 7, 8, 9, 10,
  11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 20, 21, 22, 23, 24, 25, 26, 0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15,
  16, 17, 18, 18, 19, 20, 21, 22, 23, 24, 25, 26, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 14, 15, 16, 17, 18, 19,
  20, 21, 22, 23, 24, 24, 25, 26, 0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 22, 23,
  24, 25, 26, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 23, 24, 25, 26, 0, 1, 2,
  3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 25, 26, 0, 1, 2, 4, 5, 6, 7, 8,
  9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 22, 23, 24, 25, 26, 0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13,
  14, 15, 16, 17, 18, 19, 19, 20, 21,
];

export type MalayalamDay = { month: number; date: number; year: number; star: number; monthStart: boolean };

const dayOfYear = (x: Day) => Math.round((Date.UTC(x.y, x.m, x.d) - Date.UTC(x.y, 0, 1)) / 86_400_000);

export function malayalamDay(x: Day): MalayalamDay {
  if (x.y !== 2027) throw new Error("Malayalam data covers 2027 only");
  const key = iso(x);
  let start = MONTH_STARTS[0];
  for (const s of MONTH_STARTS) if (s[0] <= key) start = s;
  const [sy, sm, sd] = start[0].split("-").map(Number);
  const date = Math.round((Date.UTC(x.y, x.m, x.d) - Date.UTC(sy, sm - 1, sd)) / 86_400_000) + 1;
  return { month: start[1], date, year: start[2], star: STARS_2027[dayOfYear(x)], monthStart: date === 1 };
}

/** The Malayalam months a Gregorian month spans, e.g. "ധനു – മകരം" and the Kollavarsham year(s). */
export function malayalamSpan(month: number): string {
  const first = malayalamDay({ y: 2027, m: month, d: 1 });
  const last = malayalamDay({ y: 2027, m: month, d: new Date(Date.UTC(2027, month + 1, 0)).getUTCDate() });
  const months =
    first.month === last.month ? ML_MONTHS[first.month] : `${ML_MONTHS[first.month]} – ${ML_MONTHS[last.month]}`;
  const years = first.year === last.year ? `${first.year}` : `${first.year}–${String(last.year).slice(-2)}`;
  return `${months} · കൊല്ലവർഷം ${years}`;
}

/**
 * Kerala Government public holidays 2027, G.O.(P) No.22/2026/GAD, 1 October 2026 (Kerala Gazette
 * Extraordinary No.2800). Id-ul-Fitr, Bakrid and Muharram may move with the moon.
 * "sameAsTn" marks days the Tamil Nadu list already shows under the same occasion.
 */
export const KERALA_HOLIDAYS_2027: Record<string, { ml: string; sameAsTn?: boolean; major?: boolean }> = {
  "2027-01-02": { ml: "മന്നം ജയന്തി" },
  "2027-01-26": { ml: "റിപ്പബ്ലിക് ദിനം", sameAsTn: true },
  "2027-03-06": { ml: "മഹാശിവരാത്രി" },
  "2027-03-10": { ml: "ഈദുൽ ഫിത്ർ", sameAsTn: true },
  "2027-03-25": { ml: "പെസഹാ വ്യാഴം" },
  "2027-03-26": { ml: "ദുഃഖവെള്ളി", sameAsTn: true },
  "2027-03-28": { ml: "ഈസ്റ്റർ" },
  "2027-04-14": { ml: "അംബേദ്കർ ജയന്തി", sameAsTn: true },
  "2027-04-15": { ml: "വിഷു", major: true },
  "2027-05-01": { ml: "മെയ് ദിനം", sameAsTn: true },
  "2027-05-17": { ml: "ബക്രീദ്", sameAsTn: true },
  "2027-06-15": { ml: "മുഹറം", sameAsTn: true },
  "2027-08-02": { ml: "കർക്കടക വാവ്" },
  "2027-08-14": { ml: "നബിദിനം" },
  "2027-08-15": { ml: "സ്വാതന്ത്ര്യ ദിനം", sameAsTn: true },
  "2027-08-24": { ml: "ശ്രീകൃഷ്ണ ജയന്തി" },
  "2027-08-28": { ml: "അയ്യങ്കാളി ജയന്തി" },
  "2027-09-11": { ml: "ഒന്നാം ഓണം" },
  "2027-09-12": { ml: "തിരുവോണം", major: true },
  "2027-09-13": { ml: "മൂന്നാം ഓണം" },
  "2027-09-14": { ml: "നാലാം ഓണം" },
  "2027-09-15": { ml: "ശ്രീനാരായണ ഗുരു ജയന്തി" },
  "2027-09-22": { ml: "ശ്രീനാരായണ ഗുരു സമാധി" },
  "2027-10-02": { ml: "ഗാന്ധി ജയന്തി", sameAsTn: true },
  "2027-10-09": { ml: "മഹാനവമി" },
  "2027-10-10": { ml: "വിജയദശമി" },
  "2027-10-28": { ml: "ദീപാവലി", sameAsTn: true },
  "2027-12-25": { ml: "ക്രിസ്മസ്", sameAsTn: true },
};

export type KeralaRow = { kind: "kerala"; day: number; when: string; names: string[]; major: boolean };

/** Kerala holidays a month's list adds: days Tamil Nadu doesn't already show, back-to-back days on one row. */
export function keralaRows(month: number): KeralaRow[] {
  const rows: Array<KeralaRow & { last: number }> = [];
  for (let d = 1; d <= daysInMonth(2027, month); d++) {
    const h = KERALA_HOLIDAYS_2027[iso({ y: 2027, m: month, d })];
    if (!h || h.sameAsTn) continue;
    const prev = rows[rows.length - 1];
    if (prev && prev.last === d - 1) {
      prev.names.push(h.ml);
      prev.last = d;
      prev.major ||= Boolean(h.major);
    } else rows.push({ kind: "kerala", day: d, when: "", names: [h.ml], major: Boolean(h.major), last: d });
  }
  return rows.map(({ last, ...r }) => {
    const wd = WEEKDAYS[weekday({ y: 2027, m: month, d: r.day })];
    return { ...r, when: last === r.day ? `${wd} ${r.day}` : `${wd} ${r.day}–${last}` };
  });
}
