import { z } from "zod";

/** Site-wide news emails: templates, links and the form schema. Shared by the organiser page and the send action. */

export const ANNOUNCEMENT_LINKS = [
  { path: "", label: "No button" },
  { path: "/help-us-test", label: "Help us test the new site" },
  { path: "/planner", label: "Trip planner" },
  { path: "/trips", label: "Upcoming trips" },
  { path: "/feedback", label: "Feedback page" },
  { path: "/profile", label: "Your profile" },
] as const;

export const BUTTON_LABEL: Record<string, string> = {
  "/help-us-test": "Try the site and tell us",
  "/planner": "Open the trip planner",
  "/trips": "See upcoming trips",
  "/feedback": "Share feedback",
  "/profile": "Open your profile",
};

export const ANNOUNCEMENT_TEMPLATES = {
  test: {
    label: "Help us test the new Sanchari site",
    subject: "Help us test the new Sanchari site",
    linkPath: "/help-us-test",
    body: `Hello from Sanchari Chennai!

We have a new website, and we'd like you to be one of the first to try it. Sign in with your Google account, look through the upcoming trips, propose a trip for next year in the trip planner, and fill in your profile.

Then tell us what you want to do with Sanchari on the site, and how you'd like new trips to be published: here, on WhatsApp, on Instagram or by email. It takes about three minutes, and your answers decide what we build next.`,
  },
  planner: {
    label: "New: the trip planner",
    subject: "Plan next year's trips with us",
    linkPath: "/planner",
    body: `We've opened the trip planner for next year.

Propose a place and a month, say "I'm in" to the ideas you like, and join the discussion on each one. Organisers will shortlist the most wanted trips and turn them into real trips.`,
  },
  trip: {
    label: "New trip published",
    subject: "A new trip is open for registration",
    linkPath: "/trips",
    body: `A new trip is now open on the site.

Add the place, dates, cost and meeting point here, and members can register straight away.`,
  },
  blank: { label: "Blank", subject: "", linkPath: "", body: "" },
} as const;

export type TemplateKey = keyof typeof ANNOUNCEMENT_TEMPLATES;

const linkPaths = ANNOUNCEMENT_LINKS.map((l) => l.path) as [string, ...string[]];

export const announcementSchema = z.object({
  campaignId: z.string().uuid(),
  subject: z.string().trim().min(3, "Add a subject.").max(140, "Keep the subject under 140 characters."),
  body: z.string().trim().min(20, "Write a little more.").max(5000, "Keep the message under 5,000 characters."),
  linkPath: z.enum(linkPaths),
});

export type AnnouncementInput = z.input<typeof announcementSchema>;

/** How many emails one press of Send delivers, so a request stays well inside the hosting time limit. */
export const ANNOUNCEMENT_BATCH = 50;

/** Everyone a news email goes to: members with an email who haven't turned news emails off. */
export const ANNOUNCEMENT_AUDIENCE = { deletedAt: null, email: { not: "" }, siteNewsOptOut: false } as const;
