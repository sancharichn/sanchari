"use server";

import { revalidatePath } from "next/cache";
import { withAudit } from "@/lib/action-audit";
import { done, fail, invalid, type ActionResult } from "@/lib/action-result";
import { handoverSchema } from "@/lib/handover";
import { prisma } from "@/lib/prisma";
import { getAdmin } from "@/lib/session";

const NO_ACCESS = "Only organisers and finance staff can change trip accounts.";

function refresh(tripId: string) {
  revalidatePath(`/admin/trips/${tripId}`);
  revalidatePath("/admin/accounts");
  revalidatePath("/trips", "layout");
}

/** Records money one organiser passed to another for this trip, such as a payback. */
export async function recordHandover(tripId: string, input: unknown): Promise<ActionResult> {
  return withAudit(async () => {
    const admin = await getAdmin("finance");
    if (!admin) return fail(NO_ACCESS);
    const parsed = handoverSchema.safeParse(input);
    if (!parsed.success) return invalid(parsed.error);
    const v = parsed.data;
    const [trip, people] = await Promise.all([
      prisma.trip.findUnique({ where: { id: tripId }, select: { id: true } }),
      prisma.user.count({ where: { id: { in: [v.fromId, v.toId] } } }),
    ]);
    if (!trip) return fail("That trip no longer exists.");
    if (people !== 2) return fail("Pick both people from the list.");
    await prisma.tripHandover.create({
      data: {
        tripId,
        fromId: v.fromId,
        toId: v.toId,
        amount: v.amount,
        method: v.method,
        reference: v.reference,
        note: v.note,
        paidAt: new Date(`${v.paidDate}T12:00:00+05:30`),
        recordedById: admin.id,
      },
    });
    refresh(tripId);
    return done("Payback recorded.");
  });
}

export async function deleteHandover(id: string): Promise<ActionResult> {
  return withAudit(async () => {
    if (!(await getAdmin("finance"))) return fail(NO_ACCESS);
    const handover = await prisma.tripHandover.findUnique({ where: { id }, select: { tripId: true } });
    if (!handover) return fail("That payback no longer exists.");
    await prisma.tripHandover.delete({ where: { id } });
    refresh(handover.tripId);
    return done("Payback removed.");
  });
}
