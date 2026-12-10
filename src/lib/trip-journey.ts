import type { PaymentStatus, RegistrationApproval, TripStatus } from "@prisma/client";

/*
 * A trip's journey, from first idea to closed books. Modelled on how tour operators run a departure
 * (inspiration → enquiry → booking → pre-trip → in-trip → post-trip): one stage at a time, each with
 * its own checklist, messages and status on the site. Organisers move the trip from stage to stage;
 * nothing advances by itself.
 */

export const TRIP_STAGES = ["IDEA", "INTEREST", "REGISTRATION", "CONFIRMED", "GETTING_READY", "ON_TRIP", "WRAP_UP", "CLOSED"] as const;
export type TripStage = (typeof TRIP_STAGES)[number];

export const STAGE_INFO: Record<TripStage, { label: string; short: string; organiser: string; member: string }> = {
  IDEA: { label: "Idea", short: "Idea", organiser: "Shape the trip: dates, place, cover photo, cost and a first day-by-day plan. Only organisers see it.", member: "Organisers are shaping this trip." },
  INTEREST: { label: "Gathering interest", short: "Interest", organiser: "The trip page is up for \"I'm interested\". Gauge numbers before committing to bookings.", member: "Tell us you're interested; this isn't a booking yet." },
  REGISTRATION: { label: "Registrations open", short: "Register", organiser: "Members request seats. Approve or decline requests; everyone who showed interest is told registrations are open.", member: "Request your seat. Organisers approve each request." },
  CONFIRMED: { label: "Seats confirmed", short: "Confirmed", organiser: "Registrations are closed. Collect payments, add the WhatsApp group and match rides.", member: "Your seat is held. Pay the organiser and join the WhatsApp group." },
  GETTING_READY: { label: "Getting ready", short: "Ready", organiser: "Final itinerary, briefing, packing and the departure checklist. Travellers get the briefing email.", member: "Read the briefing, pack, and open your trip passport." },
  ON_TRIP: { label: "On the trip", short: "On trip", organiser: "Check everyone in, log incidents and record spending as it happens.", member: "Have a great trip. Updates come on the WhatsApp group." },
  WRAP_UP: { label: "Wrap-up", short: "Wrap-up", organiser: "Settle the accounts, pay back organisers, collect feedback and photos.", member: "Share your feedback and see the trip accounts." },
  CLOSED: { label: "Closed", short: "Closed", organiser: "Books are closed. The trip stays on the site for its photos and reviews.", member: "Thank you for travelling with Sanchari." },
};

export function isStage(value: unknown): value is TripStage {
  return typeof value === "string" && (TRIP_STAGES as readonly string[]).includes(value);
}

/** The stage a trip is in when organisers haven't set one (older trips), read from its status. */
export function stageFromStatus(status: TripStatus, interestOpen: boolean): TripStage {
  switch (status) {
    case "DRAFT":
      return interestOpen ? "INTEREST" : "IDEA";
    case "OPEN":
    case "WAITLIST":
      return "REGISTRATION";
    case "FULL":
      return "CONFIRMED";
    case "ONGOING":
      return "ON_TRIP";
    case "COMPLETED":
      return "WRAP_UP";
    case "ARCHIVED":
      return "CLOSED";
  }
}

/** The stage to show: the one organisers set, unless the status has since been changed by hand. */
export function currentStage(trip: { stage: string | null; status: TripStatus; interestOpen: boolean }): TripStage {
  const derived = stageFromStatus(trip.status, trip.interestOpen);
  if (!isStage(trip.stage)) return derived;
  return statusForStage(trip.stage, trip.status).status === trip.status ? trip.stage : derived;
}

/** What the site shows for a stage: the trip status and whether "I'm interested" is open. */
export function statusForStage(stage: TripStage, current: TripStatus): { status: TripStatus; interestOpen: boolean } {
  switch (stage) {
    case "IDEA":
      return { status: "DRAFT", interestOpen: false };
    case "INTEREST":
      return { status: "DRAFT", interestOpen: true };
    case "REGISTRATION":
      return { status: current === "WAITLIST" ? "WAITLIST" : "OPEN", interestOpen: false };
    case "CONFIRMED":
    case "GETTING_READY":
      return { status: "FULL", interestOpen: false };
    case "ON_TRIP":
      return { status: "ONGOING", interestOpen: false };
    case "WRAP_UP":
    case "CLOSED":
      return { status: "COMPLETED", interestOpen: false };
  }
}

export function stageIndex(stage: TripStage) {
  return TRIP_STAGES.indexOf(stage);
}

export function nextStage(stage: TripStage): TripStage | null {
  return TRIP_STAGES[stageIndex(stage) + 1] ?? null;
}

/* ----------------------------------------------------------------------------
 * The organiser's checklist for a stage
 * ------------------------------------------------------------------------- */

/** Plain numbers about a trip, gathered once from its records. */
export type JourneyFacts = {
  meetup: boolean;
  hasCover: boolean;
  descriptionLength: number;
  priced: boolean;
  itineraryDays: number;
  interestCount: number;
  pendingApprovals: number;
  confirmedBookings: number;
  unpaidBookings: number;
  whatsappGroup: boolean;
  unmatchedRides: number;
  openTasks: number;
  totalTasks: number;
  feedbackForm: boolean;
  feedbackOpen: boolean;
  feedbackAnswers: number;
  notCheckedIn: number;
  openIncidents: number;
  expenses: number;
  accountsSettled: boolean;
  started: boolean;
  ended: boolean;
};

export type JourneyCheck = {
  id: string;
  label: string;
  done: boolean;
  /** Where to fix it, as an organiser-page tab. */
  tab?: "operations" | "roster" | "expenses" | "feedback" | "tasks" | "incidents" | "details";
  /** A calendar fact that can't be overridden (the trip has to have started, or ended). */
  blocking?: boolean;
};

/** What should be finished before a trip leaves this stage. */
export function stageChecks(stage: TripStage, f: JourneyFacts): JourneyCheck[] {
  const priced = f.meetup ? [] : [{ id: "priced", label: "Cost per person set", done: f.priced, tab: "details" as const }];
  switch (stage) {
    case "IDEA":
      return [
        { id: "cover", label: "Cover photo chosen", done: f.hasCover, tab: "details" },
        { id: "description", label: "Description written", done: f.descriptionLength >= 80, tab: "details" },
        ...priced,
        { id: "itinerary", label: "Day-by-day plan drafted", done: f.itineraryDays > 0, tab: "details" },
      ];
    case "INTEREST":
      return [
        { id: "interest", label: f.interestCount ? `${f.interestCount} interested so far` : "Someone has shown interest", done: f.interestCount > 0 },
        { id: "itinerary", label: "Day-by-day plan drafted", done: f.itineraryDays > 0, tab: "details" },
        ...priced,
      ];
    case "REGISTRATION":
      return [
        { id: "approved", label: "At least one traveller approved", done: f.confirmedBookings > 0, tab: "roster" },
        { id: "pending", label: f.pendingApprovals ? `${f.pendingApprovals} request${f.pendingApprovals === 1 ? "" : "s"} waiting for approval` : "Every request answered", done: f.pendingApprovals === 0, tab: "roster" },
        { id: "whatsapp", label: "WhatsApp group link added", done: f.whatsappGroup },
      ];
    case "CONFIRMED":
      return [
        ...(f.meetup ? [] : [{ id: "paid", label: f.unpaidBookings ? `${f.unpaidBookings} booking${f.unpaidBookings === 1 ? "" : "s"} not fully paid` : "Every booking paid", done: f.unpaidBookings === 0, tab: "operations" as const }]),
        { id: "whatsapp", label: "WhatsApp group link added", done: f.whatsappGroup },
        { id: "rides", label: f.unmatchedRides ? `${f.unmatchedRides} ride request${f.unmatchedRides === 1 ? "" : "s"} to match` : "Rides sorted", done: f.unmatchedRides === 0, tab: "operations" },
      ];
    case "GETTING_READY":
      return [
        { id: "tasks", label: f.totalTasks === 0 ? "Departure tasks listed" : f.openTasks ? `${f.openTasks} departure task${f.openTasks === 1 ? "" : "s"} open` : "Departure tasks done", done: f.totalTasks > 0 && f.openTasks === 0, tab: "tasks" },
        { id: "itinerary", label: "Final day-by-day plan on the trip page", done: f.itineraryDays > 0, tab: "details" },
        { id: "feedback-form", label: "Feedback questions ready for afterwards", done: f.feedbackForm, tab: "feedback" },
        { id: "started", label: "Departure day has come", done: f.started, blocking: true },
      ];
    case "ON_TRIP":
      return [
        { id: "checkin", label: f.notCheckedIn ? `${f.notCheckedIn} booking${f.notCheckedIn === 1 ? "" : "s"} not checked in` : "Everyone checked in", done: f.notCheckedIn === 0, tab: "operations" },
        { id: "incidents", label: f.openIncidents ? `${f.openIncidents} incident${f.openIncidents === 1 ? "" : "s"} still open` : "No open incidents", done: f.openIncidents === 0, tab: "incidents" },
        { id: "ended", label: "The trip has ended", done: f.ended, blocking: true },
      ];
    case "WRAP_UP":
      return [
        ...(f.meetup ? [] : [
          { id: "expenses", label: "Spending recorded", done: f.expenses > 0, tab: "expenses" as const },
          { id: "settled", label: "Accounts settled and organisers paid back", done: f.accountsSettled, tab: "expenses" as const },
        ]),
        { id: "feedback-open", label: "Feedback form open", done: f.feedbackOpen, tab: "feedback" },
        { id: "answers", label: f.feedbackAnswers ? `${f.feedbackAnswers} feedback answer${f.feedbackAnswers === 1 ? "" : "s"}` : "Feedback answers received", done: f.feedbackAnswers > 0, tab: "feedback" },
      ];
    case "CLOSED":
      return [];
  }
}

/** The stage a trip can move to now, with the calendar facts that still stop it. */
export function canEnter(target: TripStage, f: Pick<JourneyFacts, "started" | "ended">): string | null {
  if (target === "ON_TRIP" && !f.started) return "A trip can only be on the trail once its start date has come.";
  if ((target === "WRAP_UP" || target === "CLOSED") && !f.ended) return "Wrap-up starts once the trip's end date has passed.";
  return null;
}

/* ----------------------------------------------------------------------------
 * The member's side: where they are on their own journey
 * ------------------------------------------------------------------------- */

export type MemberStepId = "interested" | "requested" | "approved" | "paid" | "ready" | "travelled" | "feedback";
export type MemberStep = { id: MemberStepId; label: string; state: "done" | "current" | "todo" };

export type MemberJourneyInput = {
  stage: TripStage;
  meetup: boolean;
  interested: boolean;
  registration: { approvalStatus: RegistrationApproval; paymentStatus: PaymentStatus; seat: "confirmed" | "waitlist" | null } | null;
  feedbackGiven: boolean;
};

/** The steps a member sees for one trip, and the one thing to do next. */
export function memberJourney(input: MemberJourneyInput): { steps: MemberStep[]; next: string | null } {
  const { stage, meetup, interested, registration, feedbackGiven } = input;
  const at = stageIndex(stage);
  const approved = registration?.approvalStatus === "APPROVED" && registration.seat === "confirmed";
  const paid = meetup || registration?.paymentStatus === "PAID";
  const reached: Record<MemberStepId, boolean> = {
    interested: interested || Boolean(registration),
    requested: Boolean(registration),
    approved,
    paid: approved && paid,
    ready: approved && paid && at >= stageIndex("GETTING_READY"),
    travelled: approved && at >= stageIndex("WRAP_UP"),
    feedback: feedbackGiven,
  };
  const ids: MemberStepId[] = ["interested", "requested", "approved", ...(meetup ? [] : ["paid" as const]), "ready", "travelled", "feedback"];
  const labels: Record<MemberStepId, string> = { interested: "Interest", requested: "Request", approved: "Approved", paid: "Paid", ready: "Ready", travelled: "Trip", feedback: "Feedback" };
  const firstOpen = ids.find((id) => !reached[id]);
  const steps = ids.map((id) => ({ id, label: labels[id], state: reached[id] ? ("done" as const) : id === firstOpen ? ("current" as const) : ("todo" as const) }));

  let next: string | null = null;
  if (registration?.approvalStatus === "DECLINED") next = "The organisers couldn't offer you a seat on this one.";
  else if (!registration) next = stage === "INTEREST" ? "Registrations aren't open yet; you'll get an email when they are." : stage === "REGISTRATION" ? "Request your seat below." : interested ? "This trip isn't taking registrations now." : null;
  else if (registration.approvalStatus === "PENDING") next = "Waiting for an organiser to approve your request.";
  else if (registration.seat === "waitlist") next = "You're on the waitlist. We'll email you if a seat frees up.";
  else if (!paid && at < stageIndex("WRAP_UP")) next = registration.paymentStatus === "PARTIAL" ? "Pay the rest of your trip cost to the organiser." : "Pay your trip cost to the organiser.";
  else if (at < stageIndex("GETTING_READY")) next = "You're all set. The briefing comes closer to departure.";
  else if (at === stageIndex("GETTING_READY")) next = "Read the briefing and open your trip passport.";
  else if (at === stageIndex("ON_TRIP")) next = "Enjoy the trip. Updates come on the WhatsApp group.";
  else if (!feedbackGiven && stage === "WRAP_UP") next = "Tell us how it went: share your feedback.";
  else next = null;
  return { steps, next };
}
