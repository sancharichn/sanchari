import "server-only";
import { Prisma } from "@prisma/client";
import { escapeHtml, indiaBirthdayDate } from "@/lib/email-content";
import { formatDateRange } from "@/lib/format";
import { sendBirthdayEmail } from "@/lib/gmail";
import { MONTHS } from "@/lib/planner";
import { prisma } from "@/lib/prisma";
import { unsubscribeUrl } from "@/lib/site-news";
import { cleanSpecialDays, markFor, mergeSpecialDays, profileSpecialDays, type SpecialDay } from "@/lib/special-days";
import { getTrailStamps } from "@/lib/trail-queries";
import { emailFooter } from "@/lib/trip-emails";
import { tripPath } from "@/lib/trip-url";

/*
 * The monthly round-up, sent on the 1st (India time) to members who get site news: trips coming
 * up, the planner's most wanted ideas, and a personal corner (their next trip, their trail
 * passport and their special days this month).
 */

type DigestTrip = { title: string; location: string; startDate: Date; endDate: Date; href: string; note: string };
type DigestIdea = { place: string; month: number; votes: number; href: string };
type Personal = { stamps: number; nextTrip: string | null; days: SpecialDay[] };

export function digestEmail(origin: string, monthName: string, name: string, trips: DigestTrip[], ideas: DigestIdea[], me: Personal, unsubscribe: string) {
  const base = origin.replace(/\/$/, "");
  const card = (inner: string) => `<div style="margin:0 0 10px;padding:14px 16px;border:1px solid #3c6657;border-radius:14px;background:#16352a">${inner}</div>`;
  const heading = (text: string) => `<h2 style="margin:26px 0 12px;font-size:19px;color:#dfd25d">${escapeHtml(text)}</h2>`;
  const tripsHtml = trips.length
    ? trips.map((t) => card(`<a href="${escapeHtml(base + t.href)}" style="color:#f8f6ed;font-size:17px;font-weight:bold;text-decoration:none">${escapeHtml(t.title)}</a><div style="color:#b9cbc3;font-size:14px;margin-top:4px">${escapeHtml(formatDateRange(t.startDate, t.endDate))} · ${escapeHtml(t.location)}</div><div style="color:#dfd25d;font-size:13px;margin-top:4px">${escapeHtml(t.note)}</div>`)).join("")
    : `<p style="color:#d7e2dd">No trips are open yet. Watch the WhatsApp group, or propose one in the planner.</p>`;
  const ideasHtml = ideas.length
    ? ideas.map((i) => card(`<a href="${escapeHtml(base + i.href)}" style="color:#f8f6ed;font-weight:bold;text-decoration:none">${escapeHtml(i.place)}</a> <span style="color:#b9cbc3">in ${escapeHtml(MONTHS[i.month - 1])}</span><span style="float:right;color:#dfd25d">${i.votes} in</span>`)).join("")
    : "";
  const mine = [
    me.nextTrip ? `Your next trip: <b>${escapeHtml(me.nextTrip)}</b>.` : "",
    me.stamps ? `Your trail passport has <b>${me.stamps}</b> stamp${me.stamps === 1 ? "" : "s"}. <a href="${escapeHtml(base)}/trail" style="color:#dfd25d">See it</a>.` : `Your trail passport is waiting for its first stamp. <a href="${escapeHtml(base)}/trail" style="color:#dfd25d">Have a look</a>.`,
    me.days.length ? `This month: ${me.days.map((d) => `${markFor(d.kind)} ${escapeHtml(d.label)} (${d.day})`).join(", ")}.` : "",
  ].filter(Boolean).map((line) => `<p style="margin:0 0 8px;line-height:1.6;color:#d7e2dd">${line}</p>`).join("");
  const body = `<p style="line-height:1.7;color:#d7e2dd">Hi ${escapeHtml(name.split(" ")[0] || "there")}, here's what's happening on the trail in ${escapeHtml(monthName)}.</p>${heading("Coming up")}${tripsHtml}${ideasHtml ? heading("Most wanted in the planner") + ideasHtml + `<p style="font-size:14px;color:#b9cbc3">Say "I'm in" to the ones you'd join, so organisers know what to plan.</p>` : ""}${heading("Just for you")}${mine}<p style="margin-top:22px"><a href="${escapeHtml(base)}/" style="display:inline-block;padding:12px 18px;background:#e6d65c;color:#0a0a0a;text-decoration:none;border-radius:6px;font-weight:bold">Open Sanchari</a></p><p style="font-size:12px;color:#8fa89e;margin-top:20px">You get this once a month as a Sanchari member. <a href="${escapeHtml(unsubscribe)}" style="color:#8fa89e">Stop these emails</a>.</p>`;
  const html = `<div style="background:#071510;padding:24px 12px;font-family:Arial,sans-serif;color:#f6f4ed"><div style="max-width:600px;margin:0 auto;border:1px solid #315348;border-radius:24px;background:#102820;overflow:hidden"><div style="padding:22px 26px;border-bottom:1px solid #315348;background:#0a1b15"><img src="${escapeHtml(base)}/brand/sanchari-logo.svg" width="170" alt="Sanchari Chennai" style="display:block;width:170px;height:auto"><p style="margin:10px 0 0;color:#dfd25d;letter-spacing:4px;font-size:11px;font-weight:bold">${escapeHtml(monthName.toUpperCase())} ON THE TRAIL</p></div><div style="padding:26px">${body}${emailFooter()}</div></div></div>`;
  return { subject: `${monthName} on the trail: trips, ideas and your passport`, html };
}

/**
 * Sends this month's digest to members who haven't had it yet. It runs in the daily job on the
 * 1st to the 5th, sending a batch each day within the time it has, so a big list finishes too.
 */
export async function sendMonthlyDigest(origin: string, now = new Date(), budgetMs = 35_000) {
  const today = indiaBirthdayDate(now);
  if (today.day > 5) return { status: "not_today" as const };
  const started = Date.now();
  const monthName = MONTHS[today.month - 1];
  const soon = new Date(now.getTime() + 60 * 86_400_000);
  const [trips, proposals, users] = await Promise.all([
    prisma.trip.findMany({
      where: { OR: [{ status: { in: ["OPEN", "WAITLIST", "FULL"] } }, { interestOpen: true }], startDate: { gte: now, lte: soon } },
      orderBy: { startDate: "asc" },
      take: 5,
      select: { id: true, slug: true, title: true, location: true, startDate: true, endDate: true, status: true, interestOpen: true },
    }),
    prisma.tripProposal.findMany({
      where: { year: { gte: today.year }, status: { in: ["NEW", "SHORTLISTED"] } },
      select: { id: true, month: true, year: true, place: { select: { name: true } }, _count: { select: { votes: true } } },
    }),
    prisma.user.findMany({
      where: { deletedAt: null, siteNewsOptOut: false, email: { not: "" } },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, email: true, calendarDays: true, familyMembers: { select: { id: true, name: true, birthdayMonth: true, birthdayDay: true } }, birthdayMonth: true, birthdayDay: true },
    }),
  ]);
  const digestTrips: DigestTrip[] = trips.map((t) => ({
    title: t.title, location: t.location, startDate: t.startDate, endDate: t.endDate, href: tripPath(t),
    note: t.status === "DRAFT" && t.interestOpen ? "Gathering interest: tell us if you'd come" : t.status === "FULL" ? "Full: join the waitlist" : t.status === "WAITLIST" ? "Waitlist open" : "Registrations open",
  }));
  const ideas: DigestIdea[] = proposals
    .filter((p) => p.year > today.year || p.month >= today.month)
    .sort((a, b) => b._count.votes - a._count.votes)
    .slice(0, 3)
    .map((p) => ({ place: p.place.name, month: p.month, votes: p._count.votes, href: `/planner/${p.id}` }));

  let sent = 0, skipped = 0, failed = 0;
  for (const user of users) {
    if (!user.email) continue;
    if (Date.now() - started > budgetMs) break;
    let delivery;
    try {
      delivery = await prisma.birthdayDelivery.create({ data: { recipientKey: `digest:${user.id}:${today.month}`, birthdayYear: today.year, status: "SENDING" } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") { skipped++; continue; }
      throw error;
    }
    try {
      const [stamps, next] = await Promise.all([
        getTrailStamps(user.id, now),
        prisma.tripRegistration.findFirst({ where: { userId: user.id, approvalStatus: "APPROVED", trip: { startDate: { gte: now } } }, orderBy: { trip: { startDate: "asc" } }, select: { trip: { select: { title: true } } } }),
      ]);
      const days = mergeSpecialDays(profileSpecialDays(user, user.familyMembers), cleanSpecialDays(user.calendarDays)).filter((d) => d.month === today.month - 1);
      const mail = digestEmail(origin, monthName, user.name ?? "", digestTrips, ideas, { stamps: stamps.length, nextTrip: next?.trip.title ?? null, days }, unsubscribeUrl(origin, user.id));
      await sendBirthdayEmail(user.email, mail.subject, mail.html);
      await prisma.birthdayDelivery.update({ where: { id: delivery.id }, data: { status: "SENT", sentAt: new Date() } });
      sent++;
    } catch (error) {
      console.error("[digest] failed", error instanceof Error ? error.message : "unknown");
      await prisma.birthdayDelivery.update({ where: { id: delivery.id }, data: { status: "REVIEW_REQUIRED" } });
      failed++;
    }
  }
  return { status: "sent" as const, sent, skipped, failed, remaining: users.length - sent - skipped - failed };
}
