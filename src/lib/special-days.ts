import { CALENDAR_YEAR, MONTH_NAMES, weekday, type Day } from "@/lib/calendar-2027";

/** A day someone wants on their own calendar: a birthday, an anniversary or anything else. Repeats yearly. */
export type SpecialDayKind = "birthday" | "anniversary" | "other";
export type SpecialDay = { id: string; month: number; day: number; label: string; kind: SpecialDayKind };

export const SPECIAL_DAY_KINDS: { value: SpecialDayKind; label: string; mark: string }[] = [
  { value: "birthday", label: "Birthday", mark: "🎂" },
  { value: "anniversary", label: "Anniversary", mark: "💍" },
  { value: "other", label: "Special day", mark: "★" },
];
export const MAX_LABEL = 40;
/** Room on a month page: the month card lists up to this many of your own days. */
export const MAX_PER_MONTH = 6;
export const MAX_DAYS = 72;

export function markFor(kind: SpecialDayKind) {
  return SPECIAL_DAY_KINDS.find((k) => k.value === kind)?.mark ?? "★";
}

function daysIn(month: number) {
  return new Date(Date.UTC(CALENDAR_YEAR, month + 1, 0)).getUTCDate();
}

/** Cleans one entry from a form, the device or the database; null if it isn't a real day. */
export function cleanSpecialDay(raw: unknown): SpecialDay | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const month = Number(r.month);
  const day = Number(r.day);
  const label = typeof r.label === "string" ? r.label.replace(/\s+/g, " ").trim().slice(0, MAX_LABEL) : "";
  const kind = SPECIAL_DAY_KINDS.some((k) => k.value === r.kind) ? (r.kind as SpecialDayKind) : "other";
  if (!Number.isInteger(month) || month < 0 || month > 11) return null;
  if (!Number.isInteger(day) || day < 1 || day > daysIn(month)) return null;
  if (!label) return null;
  const id = typeof r.id === "string" && /^[\w-]{1,40}$/.test(r.id) ? r.id : `${month}-${day}-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 20)}`;
  return { id, month, day, label, kind };
}

/** A clean, sorted list without repeats, within the limits. */
export function cleanSpecialDays(raw: unknown): SpecialDay[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const perMonth = new Map<number, number>();
  const out: SpecialDay[] = [];
  for (const entry of raw.map(cleanSpecialDay).filter((d): d is SpecialDay => d !== null).sort(byDate)) {
    const key = `${entry.month}-${entry.day}-${entry.label.toLowerCase()}`;
    const count = perMonth.get(entry.month) ?? 0;
    if (seen.has(key) || count >= MAX_PER_MONTH || out.length >= MAX_DAYS) continue;
    seen.add(key);
    perMonth.set(entry.month, count + 1);
    out.push(entry);
  }
  return out;
}

export function byDate(a: SpecialDay, b: SpecialDay) {
  return a.month - b.month || a.day - b.day || a.label.localeCompare(b.label);
}

export function specialDaysIn(days: SpecialDay[], month: number) {
  return days.filter((d) => d.month === month).sort(byDate);
}

export function specialDayWhen(d: SpecialDay) {
  const x: Day = { y: CALENDAR_YEAR, m: d.month, d: d.day };
  return `${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][weekday(x)]} ${d.day}`;
}

export function specialDayLong(d: SpecialDay) {
  return `${d.day} ${MONTH_NAMES[d.month]}`;
}

/** The nth given weekday (0 = Sunday) of a month in the calendar year. */
function nthWeekday(month: number, wd: number, n: number) {
  const first = weekday({ y: CALENDAR_YEAR, m: month, d: 1 });
  return 1 + ((wd - first + 7) % 7) + (n - 1) * 7;
}

/** Common days people add, offered as one-tap chips (dates for the calendar year). */
export function commonDays(): Array<Omit<SpecialDay, "id">> {
  return [
    { month: 1, day: 14, label: "Valentine's Day", kind: "other" },
    { month: 4, day: nthWeekday(4, 0, 2), label: "Mother's Day", kind: "other" },
    { month: 5, day: nthWeekday(5, 0, 3), label: "Father's Day", kind: "other" },
    { month: 7, day: nthWeekday(7, 0, 1), label: "Friendship Day", kind: "other" },
    { month: 8, day: 5, label: "Teachers' Day", kind: "other" },
    { month: 10, day: 14, label: "Children's Day", kind: "other" },
  ];
}
