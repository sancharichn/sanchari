import { describe, expect, it } from "vitest";
import { canEnter, currentStage, memberJourney, nextStage, stageChecks, stageFromStatus, statusForStage, type JourneyFacts } from "./trip-journey";

const facts: JourneyFacts = {
  meetup: false, hasCover: true, descriptionLength: 200, priced: true, itineraryDays: 2, interestCount: 3,
  pendingApprovals: 0, confirmedBookings: 4, unpaidBookings: 1, whatsappGroup: true, unmatchedRides: 0,
  openTasks: 0, totalTasks: 3, feedbackForm: true, feedbackOpen: false, feedbackAnswers: 0,
  notCheckedIn: 0, openIncidents: 0, expenses: 2, accountsSettled: false, started: false, ended: false,
};

describe("trip stages", () => {
  it("reads older trips' stage from their status", () => {
    expect(stageFromStatus("DRAFT", false)).toBe("IDEA");
    expect(stageFromStatus("DRAFT", true)).toBe("INTEREST");
    expect(stageFromStatus("WAITLIST", false)).toBe("REGISTRATION");
    expect(stageFromStatus("COMPLETED", false)).toBe("WRAP_UP");
  });

  it("keeps a set stage while the status matches, and follows a hand-changed status", () => {
    expect(currentStage({ stage: "GETTING_READY", status: "FULL", interestOpen: false })).toBe("GETTING_READY");
    expect(currentStage({ stage: "GETTING_READY", status: "OPEN", interestOpen: false })).toBe("REGISTRATION");
    expect(currentStage({ stage: "nonsense", status: "ONGOING", interestOpen: false })).toBe("ON_TRIP");
  });

  it("maps stages to what the site shows", () => {
    expect(statusForStage("INTEREST", "DRAFT")).toEqual({ status: "DRAFT", interestOpen: true });
    expect(statusForStage("REGISTRATION", "WAITLIST").status).toBe("WAITLIST");
    expect(statusForStage("CLOSED", "COMPLETED").status).toBe("COMPLETED");
    expect(nextStage("WRAP_UP")).toBe("CLOSED");
    expect(nextStage("CLOSED")).toBeNull();
  });

  it("lists what's left before moving on", () => {
    const confirmed = stageChecks("CONFIRMED", facts);
    expect(confirmed.find((c) => c.id === "paid")).toMatchObject({ done: false, label: "1 booking not fully paid" });
    expect(stageChecks("CONFIRMED", { ...facts, meetup: true }).some((c) => c.id === "paid")).toBe(false);
    expect(stageChecks("GETTING_READY", facts).find((c) => c.id === "started")).toMatchObject({ done: false, blocking: true });
  });

  it("blocks stages the calendar hasn't reached", () => {
    expect(canEnter("ON_TRIP", { started: false, ended: false })).toMatch(/start date/);
    expect(canEnter("WRAP_UP", { started: true, ended: false })).toMatch(/end date/);
    expect(canEnter("CONFIRMED", { started: false, ended: false })).toBeNull();
  });
});

describe("member journey", () => {
  it("asks an approved, unpaid traveller to pay", () => {
    const j = memberJourney({ stage: "CONFIRMED", meetup: false, interested: true, registration: { approvalStatus: "APPROVED", paymentStatus: "PENDING", seat: "confirmed" }, feedbackGiven: false });
    expect(j.steps.map((s) => s.state)).toEqual(["done", "done", "done", "current", "todo", "todo", "todo"]);
    expect(j.next).toMatch(/Pay your trip cost/);
  });

  it("skips payment for meetups and asks for feedback at wrap-up", () => {
    const j = memberJourney({ stage: "WRAP_UP", meetup: true, interested: false, registration: { approvalStatus: "APPROVED", paymentStatus: "PENDING", seat: "confirmed" }, feedbackGiven: false });
    expect(j.steps.map((s) => s.id)).not.toContain("paid");
    expect(j.steps.find((s) => s.id === "feedback")?.state).toBe("current");
    expect(j.next).toMatch(/feedback/);
  });

  it("tells interested members registrations aren't open yet", () => {
    const j = memberJourney({ stage: "INTEREST", meetup: false, interested: true, registration: null, feedbackGiven: false });
    expect(j.steps[0].state).toBe("done");
    expect(j.next).toMatch(/email you|email when/);
  });
});
