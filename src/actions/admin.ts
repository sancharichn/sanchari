"use server";
import { withAudit } from "@/lib/action-audit";

import { cancelBooking, rosterSnapshot, queuePromotions } from "@/lib/waitlist";
import { revalidatePath } from "next/cache";
import { done, fail, invalid, type ActionResult } from "@/lib/action-result";
import { fromDateInputValue } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getAdmin } from "@/lib/session";
import { PAYMENT_STATUSES } from "@/lib/trips";
import { tripSlugFromTitle } from "@/lib/trip-url";
import { expenseSchema, TRIP_STATUS_VALUES, tripSchema } from "@/lib/validation";
import { RECEIPT_MAX_BYTES, RECEIPT_MAX_SIDE } from "@/lib/receipts";
import { sniffImageType } from "@/lib/shop-upload";
import type { PaymentStatus, RegistrationApproval, TripStatus } from "@prisma/client";
import { gmailConfigured } from "@/lib/gmail";
import { sendApprovalEmail, sendTripBriefingEmail, sendTripCommunicationEmail } from "@/lib/trip-emails";
import { splitRoster } from "@/lib/trips";

/*
 * Organiser actions. Every one re-checks the ADMIN role against the database
 * before touching anything; a non-admin gets the same answer whatever they try.
 */

const NO_ACCESS = "You don't have access to that.";

async function uniqueTripSlug(title: string, ignoreId?: string) {
  const base = tripSlugFromTitle(title);
  for (let suffix = 1; suffix < 100; suffix += 1) {
    const slug = suffix === 1 ? base : `${base}-${suffix}`;
    const existing = await prisma.trip.findFirst({ where: { slug, ...(ignoreId ? { id: { not: ignoreId } } : {}) }, select: { id: true } });
    if (!existing) return slug;
  }
  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}

function revalidateTripPages(tripId?: string) {
  revalidatePath("/admin", "layout");
  revalidatePath("/trips");
  revalidatePath("/");
  revalidatePath("/profile"); revalidatePath("/staff");
  if (tripId) revalidatePath(`/trips/${tripId}`);
}

export async function saveTrip(tripId: string | null, input: unknown): Promise<ActionResult> {
  return withAudit(async () => {
  if (!(await getAdmin())) return fail(NO_ACCESS);

  const parsed = tripSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;

  const data = {
    title: v.title,
    kind: v.kind,
    minimumPriorEvents: v.minimumPriorEvents,
    coverPhotoId: v.coverPhotoId,
    location: v.location,
    transportMode: v.transportMode,
    description: v.description,
    startDate: fromDateInputValue(v.startDate),
    endDate: fromDateInputValue(v.endDate),
    maxCapacity: v.maxCapacity,
    budgetEst: v.kind === "MEETUP" ? null : v.budgetEst,
    adultBudgetEst: v.kind === "MEETUP" ? null : v.adultBudgetEst,
    childBudgetEst: v.kind === "MEETUP" ? null : v.childBudgetEst,
    under5BudgetEst: v.kind === "MEETUP" ? null : v.under5BudgetEst,
    itinerary: v.itinerary,
    interestOpen: v.interestOpen,
  };

  if (tripId) {
    const existing = await prisma.trip.findUnique({ where: { id: tripId }, select: { id: true, slug: true, status: true } });
    if (!existing) return fail("That trip no longer exists.");
    // Status has its own control on the trip page; only change it here if it was sent.
    const before = await rosterSnapshot(tripId);
    await prisma.trip.update({ where: { id: tripId }, data: { ...data, interestOpen: existing.status === "DRAFT" ? data.interestOpen : false, slug: existing.slug ?? await uniqueTripSlug(v.title, tripId), ...(v.status ? { status: v.status } : {}) } });
    await queuePromotions(tripId, before);
    revalidateTripPages(tripId);
    return done("Trip saved.", { id: tripId });
  }

  const created = await prisma.trip.create({ data: { ...data, interestOpen: (v.status ?? "DRAFT") === "DRAFT" ? data.interestOpen : false, slug: await uniqueTripSlug(v.title), status: v.status ?? "DRAFT" }, select: { id: true } });
  revalidateTripPages(created.id);
  return done("Trip created.", { id: created.id });

  });
}

export async function setTripStatus(tripId: string, status: string): Promise<ActionResult> {
  return withAudit(async () => {
  if (!(await getAdmin())) return fail(NO_ACCESS);
  if (!TRIP_STATUS_VALUES.includes(status as TripStatus)) return fail("Pick a status from the list.");

  const trip = await prisma.trip.findUnique({ where: { id: tripId }, select: { endDate: true, startDate: true } });
  if (!trip) return fail("That trip no longer exists.");
  const now = Date.now();
  if (status === "ONGOING" && trip.startDate.getTime() > now) return fail("A trip can only become ongoing after its calendar start time.");
  if (status === "COMPLETED" && trip.endDate.getTime() > now) return fail("A trip can only be completed after its calendar end time.");
  const updated = await prisma.trip.updateMany({ where: { id: tripId }, data: { status: status as TripStatus, stage: null, ...(status === "DRAFT" ? {} : { interestOpen: false }) } });
  if (updated.count === 0) return fail("That trip no longer exists.");
  revalidateTripPages(tripId);
  return done("Status updated.");

  });
}

/** Only trips nobody has registered for, spent on or reviewed can be deleted; archive the rest. */
export async function deleteTrip(tripId: string): Promise<ActionResult> {
  return withAudit(async () => {
  if (!(await getAdmin())) return fail(NO_ACCESS);
  const operationalRecords = await Promise.all([prisma.tripTask.count({ where: { tripId } }), prisma.tripIncident.count({ where: { tripId } }), prisma.paymentEvent.count({ where: { tripId } })]);
  if (operationalRecords.some(Boolean)) return fail("This trip has operational history. Archive it to preserve the records.");

  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    select: { _count: { select: { registrations: true, expenses: true, feedbacks: true, responses: true } } },
  });
  if (!trip) return fail("That trip no longer exists.");
  const { registrations, expenses, feedbacks, responses } = trip._count;
  if (registrations + expenses + feedbacks + responses > 0) {
    return fail("This trip has registrations, expenses or feedback, so it can't be deleted. Set it to Archived instead.");
  }

  await prisma.trip.delete({ where: { id: tripId } });
  revalidateTripPages();
  return done("Trip deleted.");

  });
}

export async function updateRegistration(
  registrationId: string,
  change: { paymentStatus?: string; gearChecked?: boolean },
): Promise<ActionResult> {
  return withAudit(async () => {
  if (!(await getAdmin())) return fail(NO_ACCESS);

  const scope = await prisma.tripRegistration.findUnique({ where: { id: registrationId }, select: { trip: { select: { kind: true } } } });
  if (!scope) return fail("That registration no longer exists.");
  if (scope.trip.kind === "MEETUP" && (change.paymentStatus !== undefined || change.gearChecked !== undefined)) return fail("Meetups do not use payment or gear checks.");

  const data: { paymentStatus?: PaymentStatus; gearChecked?: boolean } = {};
  if (change.paymentStatus !== undefined) {
    if (await prisma.paymentEvent.count({ where: { registrationId } })) return fail("Payment status is calculated from the ledger. Record a receipt or refund in Trip day & payments.");
    if (!PAYMENT_STATUSES.includes(change.paymentStatus as PaymentStatus)) return fail("Pick a payment status from the list.");
    data.paymentStatus = change.paymentStatus as PaymentStatus;
  }
  if (change.gearChecked !== undefined) data.gearChecked = Boolean(change.gearChecked);
  if (Object.keys(data).length === 0) return fail("Nothing to change.");

  const registration = await prisma.tripRegistration
    .update({ where: { id: registrationId }, data, select: { tripId: true } })
    .catch(() => null);
  if (!registration) return fail("That registration no longer exists.");

  revalidateTripPages(registration.tripId);
  return done(data.paymentStatus ? "Payment status saved." : "Gear check saved.");

  });
}

export async function setRegistrationApproval(registrationId: string, approvalStatus: string): Promise<ActionResult> {
  return withAudit(async () => {
    if (!(await getAdmin())) return fail(NO_ACCESS);
    if (!(["PENDING", "APPROVED", "DECLINED"] as RegistrationApproval[]).includes(approvalStatus as RegistrationApproval)) return fail("Choose a valid approval status.");
    const request = await prisma.tripRegistration.findUnique({ where: { id: registrationId }, include: { trip: true } });
    if (!request) return fail("That registration no longer exists.");
    if (approvalStatus === "APPROVED" && request.approvalStatus !== "APPROVED" && request.trip.status === "WAITLIST") return fail("This trip is waitlist-only. Confirm a cancellation has freed seats, then reopen registration before approving this request.");
    const registration = await prisma.tripRegistration.update({ where: { id: registrationId }, data: { approvalStatus: approvalStatus as RegistrationApproval, approvedAt: approvalStatus === "APPROVED" ? new Date() : null }, include: { user: true, trip: true } }).catch(() => null);
    if (!registration) return fail("That registration no longer exists.");
    revalidateTripPages(registration.tripId);
    if (approvalStatus === "APPROVED" && gmailConfigured() && registration.user.email && process.env.NEXTAUTH_URL) {
      try { await sendApprovalEmail(registration.user.email, registration.trip, process.env.NEXTAUTH_URL); return done("Registration approved and email sent."); } catch { return done("Registration approved. Email delivery needs review."); }
    }
    return done(approvalStatus === "APPROVED" ? "Registration approved." : approvalStatus === "DECLINED" ? "Registration declined." : "Registration returned to pending review.");
  });
}

export async function sendTripBriefingNow(tripId: string): Promise<ActionResult> {
  {
    if (!(await getAdmin())) return fail(NO_ACCESS);
    if (!gmailConfigured() || !process.env.NEXTAUTH_URL) return fail("Gmail is not configured in the current deployment.");
    const trip = await prisma.trip.findUnique({ where: { id: tripId }, include: { registrations: { include: { user: true } } } });
    if (!trip) return fail("Trip not found.");
    const confirmed = splitRoster(trip.registrations, trip.maxCapacity).confirmed.filter((registration) => registration.user.email && !registration.user.deletedAt);
    if (!confirmed.length) return fail("There are no approved attendees with email addresses.");
    let sent = 0;
    for (const registration of confirmed) {
      try { await sendTripBriefingEmail(registration.user.email!, trip, process.env.NEXTAUTH_URL); sent += 1; } catch (error) { console.error("[trip-email] delivery failed", error); }
    }
    return sent ? done(`Sent ${sent} ${trip.kind === "MEETUP" ? "meetup" : "trip"} email${sent === 1 ? "" : "s"}.`) : fail("No trip emails were accepted. Check the Gmail credentials and delivery logs.");
  }
}

export async function sendTripCommunication(tripId: string, input: { subject: string; details: string }): Promise<ActionResult> {
  {
    if (!(await getAdmin())) return fail(NO_ACCESS);
    if (!gmailConfigured() || !process.env.NEXTAUTH_URL) return fail("Gmail is not configured in the current deployment.");
    const subject = input?.subject?.trim();
    const details = input?.details?.trim();
    if (!subject || subject.length > 140 || !details || details.length > 5000) return fail("Add a subject and trip details within the allowed length.");
    const trip = await prisma.trip.findUnique({ where: { id: tripId }, include: { registrations: { include: { user: true } } } });
    if (!trip) return fail("Trip not found.");
    const confirmed = splitRoster(trip.registrations, trip.maxCapacity).confirmed.filter((registration) => registration.user.email && !registration.user.deletedAt);
    if (!confirmed.length) return fail("There are no approved attendees with email addresses.");
    let sent = 0;
    for (const registration of confirmed) {
      try { await sendTripCommunicationEmail(registration.user.email!, trip, process.env.NEXTAUTH_URL, subject, details); sent += 1; } catch (error) { console.error("[trip-communication] delivery failed", error); }
    }
    return sent ? done(`Sent this message to ${sent} approved attendee${sent === 1 ? "" : "s"}.`) : fail("No trip emails were accepted. Check Gmail delivery logs.");
  }
}

export async function removeRegistration(registrationId: string): Promise<ActionResult> {
  return withAudit(async () => {
  if (!(await getAdmin())) return fail(NO_ACCESS);
  if (await prisma.paymentEvent.count({ where: { registrationId } })) return fail("This registration has a payment ledger. Keep it for the financial record; record any refund in Trip day & payments.");

  const registration = await cancelBooking(registrationId, "ORGANISER_CANCELLED");
  if (!registration) return fail("That registration no longer exists.");

  revalidateTripPages(registration.tripId);
  return done("Registration removed. The waitlist has moved up.");

  });
}

export async function addExpense(tripId: string, input: unknown): Promise<ActionResult> {
  return withAudit(async () => {
  if (!(await getAdmin("finance"))) return fail(NO_ACCESS);

  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;

  const [trip, payer, receipt] = await Promise.all([
    prisma.trip.findUnique({ where: { id: tripId }, select: { id: true } }),
    prisma.user.findUnique({ where: { id: v.paidById }, select: { id: true } }),
    v.receiptId ? prisma.expenseReceipt.findUnique({ where: { id: v.receiptId }, select: { tripId: true, expense: { select: { id: true } } } }) : null,
  ]);
  if (!trip) return fail("That trip no longer exists.");
  if (!payer) {
    return { ok: false, message: "Check the highlighted fields.", fieldErrors: { paidById: "Pick who paid from the list." } };
  }
  if (v.receiptId && (!receipt || receipt.tripId !== tripId || receipt.expense)) return fail("That receipt photo couldn't be attached. Upload it again.");

  await prisma.expense.create({
    data: {
      tripId,
      paidById: v.paidById,
      title: v.title,
      category: v.category,
      amount: v.amount,
      receiptUrl: v.receiptUrl,
      receiptId: v.receiptId,
      spentAt: new Date(`${v.spentDate}T12:00:00+05:30`),
    },
  });
  revalidateTripPages(tripId);
  return done("Expense added.");

  });
}

export async function updateExpense(expenseId: string, input: unknown): Promise<ActionResult> {
  return withAudit(async () => {
  if (!(await getAdmin("finance"))) return fail(NO_ACCESS);
  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  const existing = await prisma.expense.findUnique({ where: { id: expenseId }, select: { tripId: true, receiptId: true } });
  if (!existing) return fail("That expense no longer exists.");
  const [payer, receipt] = await Promise.all([
    prisma.user.findUnique({ where: { id: v.paidById }, select: { id: true } }),
    v.receiptId && v.receiptId !== existing.receiptId ? prisma.expenseReceipt.findUnique({ where: { id: v.receiptId }, select: { tripId: true, expense: { select: { id: true } } } }) : null,
  ]);
  if (!payer) return { ok: false, message: "Check the highlighted fields.", fieldErrors: { paidById: "Pick who paid from the list." } };
  if (v.receiptId && v.receiptId !== existing.receiptId && (!receipt || receipt.tripId !== existing.tripId || receipt.expense)) return fail("That receipt photo couldn't be attached. Upload it again.");
  await prisma.expense.update({
    where: { id: expenseId },
    data: { paidById: v.paidById, title: v.title, category: v.category, amount: v.amount, receiptUrl: v.receiptUrl, receiptId: v.receiptId, spentAt: new Date(`${v.spentDate}T12:00:00+05:30`) },
  });
  // A replaced or removed receipt photo isn't used anywhere else.
  if (existing.receiptId && existing.receiptId !== v.receiptId) await prisma.expenseReceipt.deleteMany({ where: { id: existing.receiptId } });
  revalidateTripPages(existing.tripId);
  return done("Expense updated.");
  });
}

/** Stores a receipt photo for a trip. The browser has shrunk it; this checks it really is a photo. */
export async function uploadExpenseReceipt(tripId: string, form: FormData): Promise<ActionResult> {
  const admin = await getAdmin("finance");
  if (!admin) return fail(NO_ACCESS);
  const file = form.get("file");
  const width = Number(form.get("width"));
  const height = Number(form.get("height"));
  if (!(file instanceof File) || file.size === 0) return fail("Choose a photo of the receipt first.");
  if (file.size > RECEIPT_MAX_BYTES) return fail("That photo is too large even after shrinking. Try a smaller one.");
  if (![width, height].every((n) => Number.isInteger(n) && n > 0 && n <= RECEIPT_MAX_SIDE)) return fail("That photo couldn't be read. Try a JPEG or PNG.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mimeType = sniffImageType(bytes);
  if (!mimeType) return fail("Only JPEG, PNG or WebP photos can be uploaded.");
  if (!(await prisma.trip.findUnique({ where: { id: tripId }, select: { id: true } }))) return fail("That trip no longer exists.");
  const receipt = await prisma.expenseReceipt.create({ data: { tripId, mimeType, data: Buffer.from(bytes), width, height, createdById: admin.id }, select: { id: true } });
  return done("Receipt photo added.", { receiptId: receipt.id });
}

export async function deleteExpense(expenseId: string): Promise<ActionResult> {
  return withAudit(async () => {
  if (!(await getAdmin("finance"))) return fail(NO_ACCESS);

  const expense = await prisma.expense.delete({ where: { id: expenseId }, select: { tripId: true, receiptId: true } }).catch(() => null);
  if (!expense) return fail("That expense no longer exists.");
  // The receipt photo belongs to this expense only.
  if (expense.receiptId) await prisma.expenseReceipt.deleteMany({ where: { id: expense.receiptId } });
  revalidateTripPages(expense.tripId);
  return done("Expense deleted.");

  });
}

export async function deleteFeedback(feedbackId: string): Promise<ActionResult> {
  return withAudit(async () => {
  if (!(await getAdmin("moderate"))) return fail(NO_ACCESS);

  const feedback = await prisma.feedback.delete({ where: { id: feedbackId }, select: { tripId: true } }).catch(() => null);
  if (!feedback) return fail("That feedback no longer exists.");
  revalidatePath("/feedback");
  revalidateTripPages(feedback.tripId ?? undefined);
  return done("Feedback deleted.");

  });
}

export async function createTripTask(tripId: string, title: string): Promise<ActionResult> {
  return withAudit(async () => {
  const admin = await getAdmin("lead", tripId); if (!admin) return fail(NO_ACCESS);
  if (typeof title !== "string") return fail("Enter a task title.");
  if (!await prisma.trip.findUnique({ where: { id: tripId } })) return fail("Trip no longer exists.");
  const clean = title.trim(); if (clean.length < 3 || clean.length > 160) return fail("Task title must be between 3 and 160 characters.");
  await prisma.tripTask.create({ data: { tripId, title: clean, ownerId: admin.id } }); revalidateTripPages(tripId); return done("Task added.");

  });
}

export async function toggleTripTask(taskId: string, completed: boolean): Promise<ActionResult> {
  return withAudit(async () => {
  const scope = await prisma.tripTask.findUnique({ where: { id: taskId }, select: { tripId: true } });
  if (!scope || !(await getAdmin("lead", scope.tripId))) return fail(NO_ACCESS);
  if (typeof completed !== "boolean") return fail("Invalid completion status.");
  const task = await prisma.tripTask.update({ where: { id: taskId }, data: { completedAt: completed ? new Date() : null }, select: { tripId: true } }).catch(() => null);
  if (!task) return fail("That task no longer exists."); revalidateTripPages(task.tripId); return done(completed ? "Task completed." : "Task reopened.");

  });
}

export async function createTripIncident(tripId: string, title: string, description: string, severity: string): Promise<ActionResult> {
  return withAudit(async () => {
  const admin = await getAdmin("lead", tripId); if (!admin) return fail(NO_ACCESS);
  if (typeof title !== "string" || typeof description !== "string" || title.length > 160 || description.length > 4000) return fail("Use a title under 160 characters and description under 4000.");
  if (!await prisma.trip.findUnique({ where: { id: tripId } })) return fail("Trip no longer exists.");
  const cleanTitle = title.trim(), cleanDescription = description.trim();
  if (cleanTitle.length < 3 || cleanDescription.length < 5) return fail("Add an incident title and description.");
  if (!["LOW", "MEDIUM", "HIGH", "CRITICAL"].includes(severity)) return fail("Pick a valid incident severity.");
  await prisma.tripIncident.create({ data: { tripId, reportedById: admin.id, title: cleanTitle, description: cleanDescription, severity } }); revalidateTripPages(tripId); return done("Incident logged.");

  });
}
