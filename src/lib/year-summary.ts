import {
  CALENDAR_YEAR,
  HOLIDAYS_2027,
  MONTH_NAMES,
  TRIP_DAYS_2027,
  WEEKDAYS,
  longWeekends,
  oneDayBridges,
  weekday,
  type Day,
} from "@/lib/calendar-2027";
import { KERALA_HOLIDAYS_2027 } from "@/lib/malayalam-2027";
import { markFor, type SpecialDay } from "@/lib/special-days";

export type SummaryItem = { when: string; label: string; mark?: string };
export type SummarySection = { title: string; items: SummaryItem[] };

const short = (x: Day) => `${WEEKDAYS[weekday(x)]} ${x.d} ${MONTH_NAMES[x.m].slice(0, 3)}`;
const fromIso = (key: string): Day => {
  const [y, m, d] = key.split("-").map(Number);
  return { y, m: m - 1, d };
};
const span = (a: Day, b: Day) =>
  a.m === b.m ? `${a.d}–${b.d} ${MONTH_NAMES[a.m].slice(0, 3)}` : `${a.d} ${MONTH_NAMES[a.m].slice(0, 3)} – ${b.d} ${MONTH_NAMES[b.m].slice(0, 3)}`;

/** The person's own days for the calendar's last pages: one short list per month, in date order. */
export function specialDaysSections(days: SpecialDay[]): SummarySection[] {
  return MONTH_NAMES.map((name, m) => ({
    title: name,
    items: days
      .filter((d) => d.month === m)
      .map((d) => ({ when: short({ y: CALENDAR_YEAR, m: d.month, d: d.day }), label: d.label, mark: markFor(d.kind) })),
  })).filter((section) => section.items.length > 0);
}

/** Sanchari's trip days, both holiday lists, long weekends and one-day-leave breaks, for the last page. */
export function holidaySections(): SummarySection[] {
  const tn = Object.entries(HOLIDAYS_2027).map(([key, name]) => ({ when: short(fromIso(key)), label: name }));
  const kerala = Object.entries(KERALA_HOLIDAYS_2027)
    .filter(([, h]) => !h.sameAsTn)
    .map(([key, h]) => ({ when: short(fromIso(key)), label: h.ml }));
  const trips = Object.entries(TRIP_DAYS_2027).map(([key, name]) => ({ when: short(fromIso(key)), label: `${name} one-day trip` }));
  const weekends = longWeekends()
    .filter((s) => s.start.y === CALENDAR_YEAR || s.end.y === CALENDAR_YEAR)
    .map((s) => ({ when: span(s.start, s.end), label: `${s.days} days off` }));
  const bridges = oneDayBridges().map((b) => ({ when: span(b.start, b.end), label: `${b.days} days off: take ${short(b.leave)} off` }));
  return [
    { title: "Sanchari trip days", items: trips },
    { title: "Long weekends", items: [...weekends, ...bridges] },
    { title: "Tamil Nadu public holidays", items: tn },
    { title: "Kerala holidays (also)", items: kerala },
  ];
}
