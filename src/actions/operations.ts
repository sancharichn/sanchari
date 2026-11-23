"use server";
import { withAudit } from "@/lib/action-audit";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { done, fail, invalid, type ActionResult } from "@/lib/action-result";
import { expectedPayment, ledgerStatus, paymentInput, travellerCharges } from "@/lib/operations";
import { toPaise } from "@/lib/format";
import { splitRoster } from "@/lib/trips";

function refresh() { revalidatePath("/admin", "layout"); revalidatePath("/profile"); revalidatePath("/staff"); }

export async function saveFeedbackFollowUp(id: string, status: string, note: string): Promise<ActionResult> {
  return withAudit(async () => {
  if (!await getAdmin("moderate")) return fail("Admin access required.");
  if (!["NEW", "IN_PROGRESS", "RESOLVED"].includes(status) || typeof note !== "string" || note.length > 4000) return fail("Choose a status and keep notes under 4000 characters.");
  const result = await prisma.feedbackResponse.updateMany({ where: { id }, data: { followUpStatus: status, followUpNote: note.trim() || null } });
  if (!result.count) return fail("Feedback no longer exists.");
  refresh(); return done("Private follow-up saved.");

  });
}

export async function recordPayment(input: unknown): Promise<ActionResult> {
  return withAudit(async () => {
  const admin = await getAdmin("finance"); if (!admin) return fail("Admin access required.");
  const parsed = paymentInput.safeParse(input); if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  try {
    await prisma.$transaction(async (tx) => {
      const duplicate = await tx.paymentEvent.findUnique({ where: { requestId: v.requestId } });
      if (duplicate) return;
      const registration = await tx.tripRegistration.findUnique({ where: { id: v.registrationId }, include: { trip: { include: { registrations: { select: { id: true, createdAt: true, partySize: true, approvalStatus: true } } } }, paymentEvents: true, user: { select: { name: true, email: true } } } });
      if (!registration) throw new Error("Registration no longer exists.");
      if (registration.trip.kind === "MEETUP") throw new Error("Meetups do not use payments.");
      if (!splitRoster(registration.trip.registrations, registration.trip.maxCapacity).confirmed.some((item) => item.id === registration.id)) throw new Error("Only confirmed bookings can have funds recorded.");
      const travellers = travellerCharges(registration.trip, registration.user.name ?? registration.user.email, registration.companions, registration.pricingSnapshot);
      const traveller = v.travellerKey ? travellers.find((person) => person.key === v.travellerKey) : null;
      if (v.travellerKey && !traveller) throw new Error("Choose a traveller from this registration.");
      if (v.heldById && !(await tx.user.findUnique({ where: { id: v.heldById }, select: { id: true } }))) throw new Error("Choose whose account the money went into.");
      const net = registration.paymentEvents.reduce((sum, event) => sum + toPaise(event.amount), 0);
      const delta = toPaise(v.amount) * (v.kind === "REFUND" ? -1 : 1);
      if (net + delta < 0) throw new Error("Refund cannot exceed the receipts recorded in this ledger.");
      const travellerNet = registration.paymentEvents.filter((event) => event.travellerKey === traveller?.key).reduce((sum, event) => sum + toPaise(event.amount), 0);
      if (traveller && travellerNet + delta < 0) throw new Error("Refund cannot exceed the funds allocated to this traveller.");
      await tx.paymentEvent.create({ data: { tripId: registration.tripId, registrationId: registration.id, recordedById: admin.id, heldById: v.heldById ?? admin.id, requestId: v.requestId, amount: new Prisma.Decimal(v.amount).mul(v.kind === "REFUND" ? -1 : 1), method: v.method, reference: v.reference || null, note: v.note || null, travellerKey: traveller?.key ?? null, travellerName: traveller?.name ?? null, receivedAt: v.receivedDate ? new Date(`${v.receivedDate}T12:00:00+05:30`) : new Date() } });
      await tx.tripRegistration.update({ where: { id: registration.id }, data: { paymentStatus: ledgerStatus(net + delta, expectedPayment(registration.trip, registration.companions, registration.pricingSnapshot), v.kind === "REFUND") } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    refresh(); return done("Ledger entry recorded. Payment status updated.");
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") return fail("Another payment changed this ledger. Please retry.");
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return done("This payment was already recorded.");
    return fail(error instanceof Error && ["Registration no longer exists.", "Meetups do not use payments.", "Only confirmed bookings can have funds recorded.", "Refund cannot exceed the receipts recorded in this ledger.", "Refund cannot exceed the funds allocated to this traveller.", "Choose a traveller from this registration.", "Choose whose account the money went into."].includes(error.message) ? error.message : "Payment could not be recorded. Please retry.");
  }

  });
}

export async function saveAttendance(id: string, count: number): Promise<ActionResult> {
  return withAudit(async () => {
  const scope = await prisma.tripRegistration.findUnique({ where: { id }, select: { tripId: true } });
  if (!scope || !(await getAdmin("lead", scope.tripId))) return fail("Staff access required.");
  if (!Number.isInteger(count) || count < 0) return fail("Enter a whole number of travellers.");
  const registration = await prisma.tripRegistration.findUnique({ where: { id }, include: { trip: { include: { registrations: true } } } });
  if (!registration || count > registration.partySize) return fail("Count must fit this registration.");
  if (registration.trip.startDate.getTime() > Date.now()) return fail("Attendance can only be recorded after the trip starts.");
  const confirmed = splitRoster(registration.trip.registrations, registration.trip.maxCapacity).confirmed;
  if (!confirmed.some((r) => r.id === id)) return fail("Waitlisted registrations cannot check in.");
  await prisma.tripRegistration.update({ where: { id }, data: { checkedInCount: count, attendance: Array.from({ length: registration.partySize }, (_, index) => index < count) } }); refresh(); return done("Attendance saved.");

  });
}

export async function saveCarpool(id: string, matched: boolean): Promise<ActionResult> {
  return withAudit(async () => {
  const scope = await prisma.tripRegistration.findUnique({ where: { id }, select: { tripId: true } });
  if (!scope || !(await getAdmin("lead", scope.tripId))) return fail("Staff access required.");
  if (typeof matched !== "boolean") return fail("Invalid carpool status.");
  const updated = await prisma.tripRegistration.updateMany({ where: { id, carpoolChoice: "NEED_RIDE" }, data: { carpoolMatched: matched } });
  if (!updated.count) return fail("Ride request no longer exists.");
  refresh(); return done("Carpool coordination updated.");

  });
}

export async function saveTaskDetails(id: string, input: unknown): Promise<ActionResult> {
  return withAudit(async () => {
  const scope = await prisma.tripTask.findUnique({ where: { id }, select: { tripId: true } });
  if (!scope || !(await getAdmin("lead", scope.tripId))) return fail("Staff access required.");
  const parsed = z.object({ title: z.string().trim().min(3).max(160), ownerId: z.string(), dueAt: z.string().refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)), "Choose a valid date.") }).safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  if (v.ownerId && !await prisma.user.findFirst({ where: { id: v.ownerId, deletedAt: null, OR: [{ role: "ADMIN" }, { staffRole: "LEADER", staffTrips: { some: { tripId: scope.tripId } } }] } })) return fail("Choose an organiser.");
  const updated = await prisma.tripTask.updateMany({ where: { id }, data: { title: v.title, ownerId: v.ownerId || null, dueAt: v.dueAt ? new Date(v.dueAt + "T00:00:00+05:30") : null } });
  if (!updated.count) return fail("Task no longer exists.");
  refresh(); return done("Task details saved.");

  });
}

export async function resolveIncident(id: string, actionTaken: string, close: boolean): Promise<ActionResult> {
  return withAudit(async () => {
  const scope = await prisma.tripIncident.findUnique({ where: { id }, select: { tripId: true } });
  if (!scope || !(await getAdmin("lead", scope.tripId))) return fail("Staff access required.");
  if (typeof actionTaken !== "string" || actionTaken.trim().length < 5 || actionTaken.length > 4000 || typeof close !== "boolean") return fail("Describe the follow-up action (5–4000 characters).");
  const updated = await prisma.tripIncident.updateMany({ where: { id }, data: { actionTaken: actionTaken.trim(), closedAt: close ? new Date() : null } });
  if (!updated.count) return fail("Incident no longer exists.");
  refresh(); return done(close ? "Incident resolved." : "Follow-up saved; incident open.");

  });
}

/** Each traveller has an independent attendance flag; aggregate remains available for reports. */
export async function saveTravellerAttendance(id: string, index: number, present: boolean): Promise<ActionResult> {
  return withAudit(async () => {
    const scope = await prisma.tripRegistration.findUnique({ where: { id }, select: { tripId: true } });
    if (!scope || !await getAdmin("lead", scope.tripId)) return fail("Staff access required.");
    if (!Number.isInteger(index) || index < 0 || typeof present !== "boolean") return fail("Choose a valid traveller.");
    try {
      await prisma.$transaction(async tx => {
        const registration = await tx.tripRegistration.findUnique({ where: { id }, include: { trip: { include: { registrations: true } } } });
        if (!registration || index >= registration.partySize) throw new Error("Traveller no longer exists.");
        if (registration.trip.startDate.getTime() > Date.now()) throw new Error("Attendance opens after the trip starts.");
        if (!splitRoster(registration.trip.registrations, registration.trip.maxCapacity).confirmed.some(r => r.id === id)) throw new Error("Only confirmed travellers can check in.");
        const saved = registration.attendance;
        const flags = Array.from({ length: registration.partySize }, (_, i) => Array.isArray(saved) ? saved[i] === true : i < registration.checkedInCount);
        flags[index] = present;
        await tx.tripRegistration.update({ where: { id }, data: { attendance: flags, checkedInCount: flags.filter(Boolean).length } });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      refresh(); return done("Traveller attendance saved.");
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) return fail("Attendance changed elsewhere. Please refresh and retry.");
      return fail(error instanceof Error ? error.message : "Attendance could not be saved.");
    }
  });
}
