"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { withAudit } from "@/lib/action-audit";
import { done, fail, type ActionResult } from "@/lib/action-result";
import { toPaise } from "@/lib/format";
import { gmailConfigured } from "@/lib/gmail";
import { expectedPayment } from "@/lib/operations";
import { prisma } from "@/lib/prisma";
import { getAdmin } from "@/lib/session";
import { sendPush } from "@/lib/push";
import { STAGE_EMAIL_AUDIENCE, stageEmail, stagePush } from "@/lib/stage-messages";
import { tripPath } from "@/lib/trip-url";
import { canEnter, isStage, STAGE_INFO, statusForStage } from "@/lib/trip-journey";
import { sendStageEmail } from "@/lib/trip-emails";
import { parseItinerary, splitRoster } from "@/lib/trips";

/**
 * Moves a trip to a stage: its status on the site follows, the feedback form opens at wrap-up, and
 * (if asked) members get that stage's email. Each member gets each stage's email once, however
 * often the trip is moved back and forth.
 */
export async function moveTripStage(tripId: string, target: string, notify: boolean): Promise<ActionResult> {
  return withAudit(async () => {
    if (!(await getAdmin())) return fail("You don't have access to that.");
    if (!isStage(target)) return fail("Pick a stage from the list.");
    const trip = await prisma.trip.findUnique({
      where: { id: String(tripId) },
      include: { registrations: { include: { user: { select: { id: true, email: true, deletedAt: true } } } }, paymentEvents: { select: { registrationId: true, amount: true } }, feedbackForm: { select: { id: true } } },
    });
    if (!trip) return fail("That trip no longer exists.");
    const now = Date.now();
    const blocked = canEnter(target, { started: trip.startDate.getTime() <= now, ended: trip.endDate.getTime() <= now });
    if (blocked) return fail(blocked);

    const { status, interestOpen } = statusForStage(target, trip.status);
    await prisma.trip.update({ where: { id: trip.id }, data: { stage: target, stageChangedAt: new Date(), status, interestOpen } });
    if (target === "WRAP_UP") {
      if (trip.feedbackForm) await prisma.feedbackForm.update({ where: { tripId: trip.id }, data: { isOpen: true } });
      else await prisma.feedbackForm.create({ data: { tripId: trip.id, isOpen: true, intro: "Thank you for travelling with us. Tell us what worked and what we can improve for the next trip." } });
    }

    let note = "";
    const audience = STAGE_EMAIL_AUDIENCE[target];
    if (notify && audience) {
      const recipients: Array<{ userId: string; email: string; due: number | null }> = [];
      if (audience === "interested") {
        const registered = new Set(trip.registrations.map((r) => r.userId));
        const interests = await prisma.tripInterest.findMany({ where: { journey: `trip:${trip.id}` }, select: { user: { select: { id: true, email: true, deletedAt: true } } } });
        for (const { user } of interests) if (!user.deletedAt && user.email && !registered.has(user.id)) recipients.push({ userId: user.id, email: user.email, due: null });
      } else {
        for (const r of splitRoster(trip.registrations, trip.maxCapacity).confirmed) {
          if (r.user.deletedAt || !r.user.email) continue;
          const expected = expectedPayment(trip, r.companions, r.pricingSnapshot);
          const paid = trip.paymentEvents.filter((p) => p.registrationId === r.id).reduce((n, p) => n + toPaise(p.amount), 0);
          recipients.push({ userId: r.user.id, email: r.user.email, due: expected === null ? null : Math.max(0, expected - paid) / 100 });
        }
      }

      // Phones and browsers with notifications on hear about it once per trip and stage.
      const pushText = stagePush(target, trip.title);
      if (pushText && recipients.length) {
        const first = await prisma.tripMessageDelivery
          .create({ data: { deliveryKey: `push-stage:${trip.id}:${target}`, recipient: "push", kind: `PUSH_${target}`, status: "SENT" } })
          .then(() => true)
          .catch(() => false);
        if (first) await sendPush(recipients.map((r) => r.userId), { ...pushText, url: `${tripPath(trip)}${pushText.path}`, tag: `trip-${trip.id}` });
      }

      if (!gmailConfigured() || !process.env.NEXTAUTH_URL) note = recipients.length ? " Emails weren't sent: Gmail isn't set up on this deployment." : " Nobody to email at this stage yet.";
      else {
        const itinerary = parseItinerary(trip.itinerary);
        let sent = 0, already = 0, failed = 0;
        for (const person of recipients) {
          const message = stageEmail(target, { ...trip, itinerary }, { due: person.due });
          if (!message) break;
          let claim;
          try {
            claim = await prisma.tripMessageDelivery.create({ data: { deliveryKey: `stage:${trip.id}:${target}:${person.userId}`, recipient: person.email, kind: `STAGE_${target}` } });
          } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") { already++; continue; }
            throw error;
          }
          try {
            await sendStageEmail(person.email, trip, process.env.NEXTAUTH_URL, message);
            await prisma.tripMessageDelivery.update({ where: { id: claim.id }, data: { status: "SENT" } });
            sent++;
          } catch (error) {
            console.error("[trip-stage] email failed", error);
            await prisma.tripMessageDelivery.update({ where: { id: claim.id }, data: { status: "REVIEW_REQUIRED" } });
            failed++;
          }
        }
        note = recipients.length === 0 ? " Nobody to email at this stage yet." : ` Emailed ${sent}${already ? `; ${already} had it already` : ""}${failed ? `; ${failed} failed (see Notifications)` : ""}.`;
      }
    }

    revalidatePath("/admin", "layout");
    revalidatePath("/trips");
    revalidatePath(`/trips/${trip.slug ?? trip.id}`);
    revalidatePath("/profile");
    revalidatePath("/");
    return done(`Moved to ${STAGE_INFO[target].label}.${note}`);
  });
}
