import { z } from "zod";

/** "Help us test the new site": what members want from Sanchari's website, and how trips should reach them. */

export const WANT_OPTIONS = [
  { id: "find-trips", label: "Find trips and register" },
  { id: "propose", label: "Propose trips and plan the year together" },
  { id: "meetups", label: "Hear about meetups and meet people" },
  { id: "photos", label: "See and share trip photos" },
  { id: "payments", label: "Keep track of payments and shared costs" },
  { id: "feedback", label: "Give feedback after trips" },
  { id: "organise", label: "Help organise trips" },
] as const;

export const CHANNEL_OPTIONS = [
  { id: "website", label: "On this website" },
  { id: "whatsapp", label: "In the WhatsApp group" },
  { id: "instagram", label: "On Instagram" },
  { id: "email", label: "By email" },
] as const;

export const EASE_LABEL: Record<number, string> = {
  1: "Hard to use",
  2: "Confusing in places",
  3: "OK",
  4: "Easy",
  5: "Very easy",
};

const wantIds = WANT_OPTIONS.map((o) => o.id) as [string, ...string[]];
const channelIds = CHANNEL_OPTIONS.map((o) => o.id) as [string, ...string[]];
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max.toLocaleString("en-IN")} characters.`)
    .optional()
    .transform((v) => (v ? v : null));

export const siteSurveySchema = z
  .object({
    wants: z.array(z.enum(wantIds)).max(wantIds.length),
    wantsOther: optionalText(500),
    channels: z.array(z.enum(channelIds)).max(channelIds.length),
    tripMustShow: optionalText(1000),
    problems: optionalText(2000),
    ease: z.preprocess((v) => (v === "" || v === null || v === undefined ? null : v), z.coerce.number().int().min(1).max(5).nullable()),
  })
  .superRefine((v, ctx) => {
    if (v.wants.length === 0 && !v.wantsOther) {
      ctx.addIssue({ code: "custom", path: ["wants"], message: "Tick at least one, or write your own." });
    }
  });

export type SiteSurveyInput = z.input<typeof siteSurveySchema>;
