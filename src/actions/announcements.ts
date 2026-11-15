"use server";

import { revalidatePath } from "next/cache";
import { done, fail, invalid, type ActionResult } from "@/lib/action-result";
import { ANNOUNCEMENT_AUDIENCE, ANNOUNCEMENT_BATCH, BUTTON_LABEL, announcementSchema } from "@/lib/announcements";
import { gmailConfigured, sendBirthdayEmail } from "@/lib/gmail";
import { auditedTransaction, prisma } from "@/lib/prisma";
import { getAdmin } from "@/lib/session";
import { unsubscribeUrl } from "@/lib/site-news";
import { announcementHtml } from "@/lib/trip-emails";

const origin = () => process.env.NEXTAUTH_URL?.trim() || "https://sancharichennai.vercel.app";

/** Sends the email only to the organiser, exactly as members will see it. */
export async function sendAnnouncementTest(input: unknown): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return fail("Only organisers can send news emails.");
  if (!admin.email) return fail("Your account has no email address to send the test to.");
  if (!gmailConfigured()) return fail("Email isn't set up on this deployment yet (Gmail settings are missing).");
  const parsed = announcementSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { subject, body, linkPath } = parsed.data;
  try {
    await sendBirthdayEmail(
      admin.email,
      `[Test] ${subject}`,
      announcementHtml(
        origin(),
        subject,
        body,
        linkPath,
        BUTTON_LABEL[linkPath] ?? "",
        unsubscribeUrl(origin(), admin.id),
      ),
    );
  } catch (error) {
    console.error("[announcement] test failed", error);
    return fail("The test email didn't send. Check the Gmail settings.");
  }
  return done(`Test sent to ${admin.email}. Check it looks right, then send it to everyone.`);
}

/**
 * Sends the next batch of an announcement. Safe to press again: each member is logged per campaign,
 * so nobody gets it twice, and a half-finished send carries on where it stopped.
 */
export async function sendAnnouncement(input: unknown): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return fail("Only organisers can send news emails.");
  if (!gmailConfigured()) return fail("Email isn't set up on this deployment yet (Gmail settings are missing).");
  const parsed = announcementSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { campaignId, subject, body, linkPath } = parsed.data;

  const existing = await prisma.announcement.findUnique({
    where: { id: campaignId },
    select: { subject: true, body: true, linkPath: true },
  });
  if (existing && (existing.subject !== subject || existing.body !== body || (existing.linkPath ?? "") !== linkPath)) {
    return fail("This email has already started going out, so it can't be changed now. Start a new email instead.");
  }
  if (!existing) {
    await auditedTransaction(admin.id, () =>
      prisma.announcement.create({
        data: { id: campaignId, subject, body, linkPath: linkPath || null, sentById: admin.id },
      }),
    );
  }

  const prefix = `announcement:${campaignId}:`;
  const [audience, sentRows] = await Promise.all([
    prisma.user.findMany({
      where: ANNOUNCEMENT_AUDIENCE,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { id: true, email: true },
    }),
    prisma.tripMessageDelivery.findMany({
      where: { deliveryKey: { startsWith: prefix }, status: "SENT" },
      select: { deliveryKey: true },
    }),
  ]);
  const sentIds = new Set(sentRows.map((r) => r.deliveryKey.slice(prefix.length)));
  const pending = audience.filter((u) => !sentIds.has(u.id));
  const batch = pending.slice(0, ANNOUNCEMENT_BATCH);

  let sent = 0;
  let failed = 0;
  for (const member of batch) {
    const deliveryKey = `${prefix}${member.id}`;
    await auditedTransaction(admin.id, () =>
      prisma.tripMessageDelivery.upsert({
        where: { deliveryKey },
        create: { deliveryKey, recipient: member.email, kind: "ANNOUNCEMENT_EMAIL", status: "SENDING" },
        update: { status: "SENDING" },
      }),
    );
    try {
      await sendBirthdayEmail(
        member.email,
        subject,
        announcementHtml(
          origin(),
          subject,
          body,
          linkPath,
          BUTTON_LABEL[linkPath] ?? "",
          unsubscribeUrl(origin(), member.id),
        ),
      );
      await auditedTransaction(admin.id, () =>
        prisma.tripMessageDelivery.update({ where: { deliveryKey }, data: { status: "SENT" } }),
      );
      sent += 1;
    } catch (error) {
      console.error("[announcement] delivery failed", error);
      await auditedTransaction(admin.id, () =>
        prisma.tripMessageDelivery.update({ where: { deliveryKey }, data: { status: "REVIEW_REQUIRED" } }),
      );
      failed += 1;
    }
  }

  // Failed ones stay pending so the next press retries them.
  const remaining = pending.length - sent;
  const total = sentIds.size + sent;
  await auditedTransaction(admin.id, () =>
    prisma.announcement.update({
      where: { id: campaignId },
      data: { sentCount: total, finishedAt: remaining === 0 ? new Date() : null },
    }),
  );
  revalidatePath("/admin/announcements");

  if (batch.length && !sent)
    return fail("None of this batch went out. Check the Gmail settings and the Delivery page.");
  const failNote = failed ? ` ${failed} didn't go through and will be retried with the next batch.` : "";
  if (remaining === 0)
    return done(`Done: ${total} member${total === 1 ? "" : "s"} received this email.${failNote}`, {
      remaining: 0,
      total,
    });
  return done(`${total} sent so far, ${remaining} still to go. Press "Send the next batch" to carry on.${failNote}`, {
    remaining,
    total,
  });
}
