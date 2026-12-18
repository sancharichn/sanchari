import "server-only";
import { Prisma } from "@prisma/client";
import { escapeHtml, indiaBirthdayDate } from "@/lib/email-content";
import { sendBirthdayEmail } from "@/lib/gmail";
import { prisma } from "@/lib/prisma";
import { sendPush } from "@/lib/push";
import { markFor, profileSpecialDays, mergeSpecialDays, cleanSpecialDays, type SpecialDay } from "@/lib/special-days";
import { emailFooter } from "@/lib/trip-emails";

/*
 * The calendar's special days, by email:
 *  - a reminder the day before each of a member's days (their family's birthdays included), and
 *  - a Sanchari greeting on a day the member marked as their own (their anniversary).
 * A member's own birthday is greeted by the birthday email, so it's left out of both.
 */

function shell(origin: string, kicker: string, title: string, body: string) {
  const base = origin.replace(/\/$/, "");
  return `<div style="background:#071510;padding:24px 12px;font-family:Arial,sans-serif;color:#f6f4ed"><div style="max-width:600px;margin:0 auto;border:1px solid #315348;border-radius:24px;background:#102820;overflow:hidden"><div style="padding:22px 26px;border-bottom:1px solid #315348;background:#0a1b15"><img src="${escapeHtml(base)}/brand/sanchari-logo.svg" width="170" alt="Sanchari Chennai" style="display:block;width:170px;height:auto"><p style="margin:10px 0 0;color:#dfd25d;letter-spacing:4px;font-size:11px;font-weight:bold">TRAVEL WITH NATURE</p></div><div style="padding:26px"><p style="margin:0;color:#dfd25d;font-size:12px;font-weight:bold;letter-spacing:2px">${escapeHtml(kicker)}</p><h1 style="margin:10px 0 16px;font-size:28px;line-height:1.2;color:#f8f6ed">${escapeHtml(title)}</h1>${body}${emailFooter()}</div></div></div>`;
}

export function reminderEmail(origin: string, name: string, days: SpecialDay[]) {
  const first = days[0];
  const title = days.length === 1 ? `Tomorrow: ${first.label}` : `Tomorrow: ${days.length} special days`;
  const list = `<ul style="padding:0;list-style:none;margin:0 0 18px">${days.map((d) => `<li style="margin:0 0 8px;padding:12px 14px;border:1px solid #3c6657;border-radius:14px;background:#16352a;font-size:17px">${markFor(d.kind)} ${escapeHtml(d.label)}</li>`).join("")}</ul>`;
  const body = `<p style="line-height:1.7;color:#d7e2dd">Hi ${escapeHtml(name.split(" ")[0] || "there")}, a little nudge from your Sanchari calendar so tomorrow doesn't sneak up on you.</p>${list}<p style="line-height:1.7;color:#d7e2dd">A call, a card or a cake: whatever you plan, we hope it's a lovely day.</p><p><a href="${escapeHtml(origin.replace(/\/$/, ""))}/calendar" style="display:inline-block;padding:12px 18px;background:#e6d65c;color:#0a0a0a;text-decoration:none;border-radius:6px;font-weight:bold">Open my calendar</a></p><p style="font-size:12px;color:#8fa89e">You get this because these days are on your Sanchari calendar. Remove a day there (or from your family details) to stop its reminder.</p>`;
  return { subject: title, html: shell(origin, "FROM YOUR CALENDAR", title, body) };
}

export function greetingEmail(origin: string, name: string, day: SpecialDay) {
  const anniversary = day.kind === "anniversary";
  const title = anniversary ? `Happy anniversary, ${name.split(" ")[0] || "friend"}!` : `Happy ${day.label}!`;
  const body = `<p style="line-height:1.8;color:#d7e2dd;font-size:17px">${anniversary ? "Here's to the two of you, and to every road you've travelled together. May the year ahead bring new places, slow mornings and many more shared stories." : "Wishing you a joyful day from all of us at Sanchari."}</p><div style="margin:22px 0;padding:16px;border:1px solid #3c6657;border-radius:16px;background:#16352a;color:#dfd25d">With love from your Sanchari family 🌿</div><p style="font-size:12px;color:#8fa89e">Sent because you marked "${escapeHtml(day.label)}" as your own day on your Sanchari calendar.</p>`;
  return { subject: title, html: shell(origin, "A WISH FROM THE TRAIL", title, body) };
}

/** Claims a delivery once per key per year; false when it was already claimed. */
async function claim(key: string, year: number) {
  try {
    return await prisma.birthdayDelivery.create({ data: { recipientKey: key, birthdayYear: year, status: "SENDING" } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return null;
    throw error;
  }
}

/** Sends today's reminders (for tomorrow's days) and greetings (for today's own days). */
export async function sendSpecialDayEmails(origin: string, now = new Date()) {
  const today = indiaBirthdayDate(now);
  const t = new Date(Date.UTC(today.year, today.month - 1, today.day + 1));
  const tomorrow = { month: t.getUTCMonth(), day: t.getUTCDate() };
  const todayMonth = today.month - 1;

  const users = await prisma.user.findMany({
    where: {
      deletedAt: null,
      OR: [
        { calendarDays: { some: { OR: [{ month: tomorrow.month, day: tomorrow.day }, { month: todayMonth, day: today.day, own: true }] } } },
        { familyMembers: { some: { birthdayMonth: tomorrow.month + 1, birthdayDay: tomorrow.day } } },
      ],
    },
    select: { id: true, name: true, email: true, calendarDays: true, familyMembers: { select: { id: true, name: true, birthdayMonth: true, birthdayDay: true } } },
  });

  let reminders = 0, greetings = 0, skipped = 0, failed = 0;
  for (const user of users) {
    if (!user.email) continue;
    const all = mergeSpecialDays(profileSpecialDays({ birthdayMonth: null, birthdayDay: null }, user.familyMembers), cleanSpecialDays(user.calendarDays));
    const due = all.filter((d) => d.month === tomorrow.month && d.day === tomorrow.day);
    if (due.length) {
      const delivery = await claim(`remind:${user.id}:${tomorrow.month + 1}-${tomorrow.day}`, t.getUTCFullYear());
      if (!delivery) skipped++;
      else {
        await sendPush([user.id], { title: due.length === 1 ? `Tomorrow: ${due[0].label}` : `Tomorrow: ${due.length} special days`, body: due.map((d) => d.label).join(", "), url: "/calendar", tag: "special-days" });
        const mail = reminderEmail(origin, user.name ?? "", due);
        try {
          await sendBirthdayEmail(user.email, mail.subject, mail.html);
          await prisma.birthdayDelivery.update({ where: { id: delivery.id }, data: { status: "SENT", sentAt: new Date() } });
          reminders++;
        } catch {
          await prisma.birthdayDelivery.update({ where: { id: delivery.id }, data: { status: "REVIEW_REQUIRED" } });
          failed++;
        }
      }
    }
    for (const day of all.filter((d) => d.own && d.month === todayMonth && d.day === today.day)) {
      const delivery = await claim(`greet:${user.id}:${day.month + 1}-${day.day}:${day.label.toLowerCase()}`.slice(0, 180), today.year);
      if (!delivery) { skipped++; continue; }
      const mail = greetingEmail(origin, user.name ?? "", day);
      try {
        await sendBirthdayEmail(user.email, mail.subject, mail.html);
        await prisma.birthdayDelivery.update({ where: { id: delivery.id }, data: { status: "SENT", sentAt: new Date() } });
        greetings++;
      } catch {
        await prisma.birthdayDelivery.update({ where: { id: delivery.id }, data: { status: "REVIEW_REQUIRED" } });
        failed++;
      }
    }
  }
  return { reminders, greetings, skipped, failed };
}
