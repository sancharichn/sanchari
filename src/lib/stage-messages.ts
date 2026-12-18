import { formatDateRange, formatINR } from "./format";
import type { TripStage } from "./trip-journey";

/*
 * The words members get when a trip moves on: an email that goes out by itself, and a WhatsApp
 * message organisers send with one tap. Same facts in both, so the two never disagree.
 */

export type StageTrip = { title: string; location: string; startDate: Date; endDate: Date; kind: string; whatsappGroupInviteUrl?: string | null; itinerary?: Array<{ title: string }> };

/** Stages that email members when a trip first reaches them, and who gets it. */
export const STAGE_EMAIL_AUDIENCE: Partial<Record<TripStage, "interested" | "travellers">> = {
  REGISTRATION: "interested",
  CONFIRMED: "travellers",
  GETTING_READY: "travellers",
  WRAP_UP: "travellers",
};

export type StageEmail = { subject: string; paragraphs: string[]; button: { label: string; path: "" | "/passport" | "/feedback" } ; list?: string[] };

/** The email for one member. `due` is what they still owe, in rupees, when it's a payment stage. */
export function stageEmail(stage: TripStage, trip: StageTrip, opts: { due?: number | null } = {}): StageEmail | null {
  const when = `${formatDateRange(trip.startDate, trip.endDate)} · ${trip.location}`;
  const meetup = trip.kind === "MEETUP";
  const group = trip.whatsappGroupInviteUrl ? "Join the trip's WhatsApp group from the trip page for updates." : "";
  switch (stage) {
    case "REGISTRATION":
      return {
        subject: "Registrations are open",
        paragraphs: [when, `You told us you'd like to come on ${trip.title}. Seats are open now: request yours on the trip page.`, "Organisers approve each request in order, so the earlier the better."],
        button: { label: "Request my seat", path: "" },
      };
    case "CONFIRMED":
      return {
        subject: "Your seat is confirmed",
        paragraphs: [
          when,
          "Registrations have closed and your seat is held.",
          meetup ? "There's nothing to pay for this meetup." : opts.due && opts.due > 0 ? `Please pay ${formatINR(opts.due)} to the organiser. If you've already paid, thank you: it may not be recorded yet.` : "Your payment is recorded. Thank you.",
          group,
        ].filter(Boolean),
        button: { label: "Open your trip", path: "" },
      };
    case "GETTING_READY":
      return {
        subject: meetup ? "Your meetup briefing" : "Your trip briefing",
        paragraphs: [when, "Here's the plan. Your trip passport has the details for the day: meeting point, contacts and what to carry.", group].filter(Boolean),
        list: trip.itinerary?.map((d, i) => `Day ${i + 1}: ${d.title}`),
        button: { label: "Open my trip passport", path: "/passport" },
      };
    case "WRAP_UP":
      return {
        subject: "Thank you for travelling with us",
        paragraphs: [
          `${trip.title}, ${when}.`,
          "Tell us what worked and what we can do better: the feedback form takes about two minutes.",
          meetup ? "" : "The trip accounts are on the trip page, so you can see how the money was spent.",
        ].filter(Boolean),
        button: { label: "Share my feedback", path: "/feedback" },
      };
    default:
      return null;
  }
}

/** A ready-written WhatsApp message for the trip's group (or interest group) at this stage. */
export function stageWhatsapp(stage: TripStage, trip: StageTrip, url: string): string {
  const when = `${formatDateRange(trip.startDate, trip.endDate)}, ${trip.location}`;
  const lines: Record<TripStage, string[]> = {
    IDEA: [`🌿 Something new is being planned: *${trip.title}* (${when}). More soon!`],
    INTEREST: [`🌿 *${trip.title}*`, when, "", "We're gauging interest before we book. If you'd like to come, tap \"I'm interested\" on the trip page (not a booking yet):", url],
    REGISTRATION: [`✅ Registrations are open for *${trip.title}*`, when, "", "Request your seat here. Organisers approve requests in order:", url],
    CONFIRMED: [`🎒 *${trip.title}*: registrations are closed and seats are confirmed.`, "", trip.kind === "MEETUP" ? "See you there!" : "If you haven't paid yet, please pay the organiser this week. Your trip page shows your amount:", url],
    GETTING_READY: [`🧭 *${trip.title}* is almost here (${when}).`, "", ...(trip.itinerary?.length ? [...trip.itinerary.map((d, i) => `Day ${i + 1}: ${d.title}`), ""] : []), "Open your trip passport for the meeting point, contacts and packing list:", `${url}/passport`],
    ON_TRIP: [`🚐 Good morning, travellers! *${trip.title}* is on. Please check in with your organiser when you arrive. Updates will come here.`],
    WRAP_UP: [`🙏 Thank you for coming on *${trip.title}*!`, "", "Please share your feedback (2 minutes). It shapes the next trip:", `${url}/feedback`, "", "Add your photos to the shared album too."],
    CLOSED: [`📒 The accounts for *${trip.title}* are closed. Thank you, everyone. See you on the next trail!`],
  };
  return lines[stage].join("\n");
}

/** A one-to-one payment nudge, for a member who opted in to WhatsApp. */
export function paymentNudge(name: string, trip: StageTrip, due: number, url: string) {
  return `Hi ${name.split(" ")[0]}, a gentle reminder for *${trip.title}* (${formatDateRange(trip.startDate, trip.endDate)}): ${formatINR(due)} is still to be paid. If you've already paid, please share the reference so we can record it. ${url}`;
}

/** The short phone notification for a stage, and which page of the trip it opens. */
export function stagePush(stage: TripStage, title: string): { title: string; body: string; path: "" | "/passport" | "/feedback" } | null {
  switch (stage) {
    case "REGISTRATION":
      return { title: "Registrations are open", body: `${title}: request your seat now.`, path: "" };
    case "CONFIRMED":
      return { title: "Your seat is confirmed", body: `${title}: see what's next.`, path: "" };
    case "GETTING_READY":
      return { title: "Your trip briefing is ready", body: `${title}: meeting point, contacts and packing list.`, path: "/passport" };
    case "WRAP_UP":
      return { title: "How was the trip?", body: `${title}: share your feedback in two minutes.`, path: "/feedback" };
    default:
      return null;
  }
}
