/**
 * The Sanchari 2027 calendar: Tamil Nadu Government public holidays, long weekends, one-day-off
 * bridges and the group's one-day trip days. Dates are plain YYYY-MM-DD strings (Chennai days).
 */

export const CALENDAR_YEAR = 2027;

/**
 * Tamil Nadu Government public holidays 2027, G.O.(Ms.) No.613, Public (Miscellaneous) Department,
 * 6 October 2026. The bank-only annual closing on 1 April is left out.
 */
export const HOLIDAYS_2027: Record<string, string> = {
  "2027-01-01": "New Year's Day",
  "2027-01-15": "Pongal",
  "2027-01-16": "Thiruvalluvar Day",
  "2027-01-17": "Uzhavar Thirunal",
  "2027-01-22": "Thai Poosam",
  "2027-01-26": "Republic Day",
  "2027-03-10": "Ramzan",
  "2027-03-26": "Good Friday",
  "2027-04-07": "Telugu New Year",
  "2027-04-14": "Tamil New Year · Ambedkar Jayanthi",
  "2027-04-19": "Mahaveer Jayanthi",
  "2027-05-01": "May Day",
  "2027-05-17": "Bakrid",
  "2027-06-15": "Muharram",
  "2027-08-15": "Independence Day · Milad-un-Nabi",
  "2027-08-25": "Krishna Jayanthi",
  "2027-09-04": "Vinayakar Chathurthi",
  "2027-10-02": "Gandhi Jayanthi",
  "2027-10-08": "Ayutha Pooja",
  "2027-10-09": "Vijaya Dasami",
  "2027-10-28": "Deepavali",
  "2027-12-25": "Christmas",
};

/** Sanchari's one-day trips on national holidays. */
export const TRIP_DAYS_2027: Record<string, string> = {
  "2027-01-26": "Republic Day",
  "2027-08-15": "Independence Day",
  "2027-10-02": "Gandhi Jayanthi",
};

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** A calendar day without time zones: month is 0-based. */
export type Day = { y: number; m: number; d: number };

const utc = (x: Day) => Date.UTC(x.y, x.m, x.d);
const fromUtc = (t: number): Day => {
  const dt = new Date(t);
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth(), d: dt.getUTCDate() };
};
export const addDays = (x: Day, n: number) => fromUtc(utc(x) + n * 86_400_000);
export const weekday = (x: Day) => new Date(utc(x)).getUTCDay();
export const iso = (x: Day) => `${x.y}-${String(x.m + 1).padStart(2, "0")}-${String(x.d).padStart(2, "0")}`;
export const sameDay = (a: Day, b: Day) => utc(a) === utc(b);
export const between = (x: Day, a: Day, b: Day) => utc(x) >= utc(a) && utc(x) <= utc(b);
export const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
export const dayCount = (a: Day, b: Day) => Math.round((utc(b) - utc(a)) / 86_400_000) + 1;

export const isHoliday = (x: Day, holidays = HOLIDAYS_2027) => iso(x) in holidays;
export const isOff = (x: Day, holidays = HOLIDAYS_2027) =>
  weekday(x) === 0 || weekday(x) === 6 || isHoliday(x, holidays);

export type Span = { start: Day; end: Day; days: number };
export type Bridge = Span & { leave: Day };

/** Runs of three or more days off in a row that include at least one public holiday. */
export function longWeekends(year = CALENDAR_YEAR, holidays = HOLIDAYS_2027): Span[] {
  const spans: Span[] = [];
  for (let x: Day = { y: year - 1, m: 11, d: 26 }; utc(x) <= Date.UTC(year + 1, 0, 6); x = addDays(x, 1)) {
    if (!isOff(x, holidays) || isOff(addDays(x, -1), holidays)) continue;
    let end = x;
    let hasHoliday = isHoliday(x, holidays);
    while (isOff(addDays(end, 1), holidays)) {
      end = addDays(end, 1);
      if (isHoliday(end, holidays)) hasHoliday = true;
    }
    const days = dayCount(x, end);
    if (days >= 3 && hasHoliday && (x.y === year || end.y === year)) spans.push({ start: x, end, days });
  }
  return spans;
}

/** Working days that sit between a holiday and a weekend: one day of leave joins them up. */
export function oneDayBridges(year = CALENDAR_YEAR, holidays = HOLIDAYS_2027): Bridge[] {
  const out: Bridge[] = [];
  for (let x: Day = { y: year, m: 0, d: 1 }; x.y === year; x = addDays(x, 1)) {
    const before = addDays(x, -1);
    const after = addDays(x, 1);
    if (isOff(x, holidays) || !isOff(before, holidays) || !isOff(after, holidays)) continue;
    if (!isHoliday(before, holidays) && !isHoliday(after, holidays)) continue;
    let start = before;
    while (isOff(addDays(start, -1), holidays)) start = addDays(start, -1);
    let end = after;
    while (isOff(addDays(end, 1), holidays)) end = addDays(end, 1);
    out.push({ leave: x, start, end, days: dayCount(start, end) });
  }
  return out;
}

export const formatDay = (x: Day) => `${WEEKDAYS[weekday(x)]} ${x.d}`;
export const formatSpan = (a: Day, b: Day) =>
  `${WEEKDAYS[weekday(a)]} ${a.d} – ${WEEKDAYS[weekday(b)]} ${b.d}${a.m !== b.m ? ` ${MONTH_NAMES[b.m].slice(0, 3)}` : ""}`;

export type MonthRow =
  | { kind: "holiday"; day: number; when: string; names: string[]; trip: boolean; longWeekend?: { days: number; label: string } }
  | { kind: "bridge"; day: number; when: string; days: number; label: string };

/** What a month's list shows: back-to-back holidays share a row, a long weekend rides on its first holiday. */
export function monthRows(year: number, month: number, holidays = HOLIDAYS_2027, trips = TRIP_DAYS_2027): MonthRow[] {
  const runs = longWeekends(year, holidays);
  const flagged = new Set<Span>();
  const groups: Array<{ start: Day; end: Day; names: string[] }> = [];
  for (let d = 1; d <= daysInMonth(year, month); d++) {
    const x = { y: year, m: month, d };
    if (!isHoliday(x, holidays)) continue;
    const last = groups[groups.length - 1];
    if (last && sameDay(addDays(last.end, 1), x) && !(iso(x) in trips) && !(iso(last.start) in trips)) {
      last.end = x;
      last.names.push(holidays[iso(x)]);
    } else groups.push({ start: x, end: x, names: [holidays[iso(x)]] });
  }
  const rows: MonthRow[] = groups.map((g) => {
    const run = runs.find((r) => between(g.start, r.start, r.end));
    let longWeekend: { days: number; label: string } | undefined;
    if (run && !flagged.has(run)) {
      flagged.add(run);
      longWeekend = { days: run.days, label: formatSpan(run.start, run.end) };
    }
    const when = sameDay(g.start, g.end) ? formatDay(g.start) : `${WEEKDAYS[weekday(g.start)]} ${g.start.d}–${g.end.d}`;
    return { kind: "holiday", day: g.start.d, when, names: g.names, trip: iso(g.start) in trips, longWeekend };
  });
  for (const b of oneDayBridges(year, holidays).filter((b) => b.leave.m === month)) {
    rows.push({ kind: "bridge", day: b.leave.d, when: formatDay(b.leave), days: b.days, label: formatSpan(b.start, b.end) });
  }
  return rows;
}
