import { z } from "zod";
import type { TripKind } from "@prisma/client";

/**
 * The trip planner: members propose where and when the group could travel next year,
 * the group weighs in, and organisers turn the best ideas into trips.
 */

export const MONTHS = [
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
] as const;

export const PROPOSAL_STATUSES = ["NEW", "SHORTLISTED", "PLANNED", "NOT_THIS_YEAR"] as const;
export type ProposalStatusValue = (typeof PROPOSAL_STATUSES)[number];

export const PROPOSAL_STATUS_LABEL: Record<ProposalStatusValue, string> = {
  NEW: "Proposed",
  SHORTLISTED: "Shortlisted",
  PLANNED: "Planned",
  NOT_THIS_YEAR: "Not this year",
};

/** The year the planner opens on: the coming year. */
export function plannerYear(now: Date) {
  return now.getFullYear() + 1;
}

/** "ooty " and "Ooty" are the same place; this key keeps the shared list free of duplicates. */
export function placeKey(name: string) {
  return name
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const dateInput = z
  .string()
  .trim()
  .regex(/^(\d{4}-\d{2}-\d{2})?$/, "Pick a date from the calendar.")
  .optional()
  .transform((v) => (v ? v : null));

export const placeSchema = z.object({
  name: z.string().trim().min(2, "Name the place.").max(80, "Keep the place name under 80 characters."),
  region: z
    .string()
    .trim()
    .max(80, "Keep the area under 80 characters.")
    .optional()
    .transform((v) => (v ? v : null)),
});

export const proposalSchema = z
  .object({
    year: z.coerce.number().int().min(2026).max(2100),
    placeId: z.string().trim().min(1, "Pick a place, or add a new one."),
    kind: z.enum(["MEETUP", "DAY_TRIP", "STAY_BACK", "INTERNATIONAL", "TREK"], {
      errorMap: () => ({ message: "Pick what kind of trip this is." }),
    }),
    month: z.coerce.number({ invalid_type_error: "Pick a month." }).int().min(1, "Pick a month.").max(12, "Pick a month."),
    startDate: dateInput,
    endDate: dateInput,
    note: z
      .string()
      .trim()
      .max(1000, "Keep the note under 1,000 characters.")
      .optional()
      .transform((v) => (v ? v : null)),
    mapUrl: z
      .string()
      .trim()
      .max(800, "That link is too long. Use Share → Copy link in Google Maps.")
      .optional()
      .transform((v) => (v ? v : null)),
  })
  .superRefine((v, ctx) => {
    if (v.endDate && !v.startDate) {
      ctx.addIssue({ code: "custom", path: ["startDate"], message: "Add the first day too." });
    }
    if (v.startDate) {
      const [y, m] = v.startDate.split("-").map(Number);
      if (y !== v.year || m !== v.month) {
        ctx.addIssue({ code: "custom", path: ["startDate"], message: `Pick a date in ${MONTHS[v.month - 1]} ${v.year}.` });
      }
    }
    if (v.startDate && v.endDate && v.endDate < v.startDate) {
      ctx.addIssue({ code: "custom", path: ["endDate"], message: "The last day can't be before the first." });
    }
    if (v.startDate && v.endDate && daysBetween(v.startDate, v.endDate) > 20) {
      ctx.addIssue({ code: "custom", path: ["endDate"], message: "Keep a proposal under three weeks." });
    }
  });

export const commentSchema = z.object({
  body: z.string().trim().min(2, "Write a little more.").max(1000, "Keep it under 1,000 characters."),
});

export const organiserUpdateSchema = z.object({
  status: z.enum(PROPOSAL_STATUSES, { errorMap: () => ({ message: "Pick a status." }) }),
  organiserNote: z
    .string()
    .trim()
    .max(1000, "Keep the note under 1,000 characters.")
    .optional()
    .transform((v) => (v ? v : null)),
});

export type ProposalInput = z.input<typeof proposalSchema>;

function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** A span on the calendar: exact days, or a whole month when no dates were given. */
export type Span = { year: number; month: number; start: string | null; end: string | null };

/** ISO day (yyyy-mm-dd) in India, where every trip happens, for comparing dates. */
export function isoDay(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** How two spans meet: on the same days, or only in the same month (when either has no dates). */
export function clashBetween(a: Span, b: Span): "dates" | "month" | null {
  if (a.start && b.start) {
    const aEnd = a.end ?? a.start;
    const bEnd = b.end ?? b.start;
    return a.start <= bEnd && b.start <= aEnd ? "dates" : null;
  }
  return a.year === b.year && a.month === b.month ? "month" : null;
}

export type ClashCandidate = Span & { id: string; label: string; kind: "proposal" | "trip" };

/** Everything that overlaps a span, closest clashes first. */
export function findClashes(span: Span, others: ClashCandidate[], ignoreId?: string) {
  return others
    .filter((o) => o.id !== ignoreId)
    .map((o) => ({ ...o, clash: clashBetween(span, o) }))
    .filter((o): o is ClashCandidate & { clash: "dates" | "month" } => o.clash !== null)
    .sort((x, y) => (x.clash === y.clash ? 0 : x.clash === "dates" ? -1 : 1));
}

/** "14–15 Nov", "Any time in November". */
export function whenLabel(span: Span) {
  if (!span.start) return `Any time in ${MONTHS[span.month - 1]}`;
  const fmt = (d: string, withMonth: boolean) => {
    const date = new Date(`${d}T00:00:00Z`);
    return new Intl.DateTimeFormat("en-IN", { day: "numeric", ...(withMonth ? { month: "short" } : {}), timeZone: "UTC" }).format(date);
  };
  if (!span.end || span.end === span.start) return fmt(span.start, true);
  const sameMonth = span.start.slice(0, 7) === span.end.slice(0, 7);
  return `${fmt(span.start, !sameMonth)}–${fmt(span.end, true)}`;
}

export const KIND_SHORT: Record<TripKind, string> = {
  MEETUP: "Meetup",
  DAY_TRIP: "Day trip",
  STAY_BACK: "Stay-back",
  INTERNATIONAL: "International",
  TREK: "Trek",
};
