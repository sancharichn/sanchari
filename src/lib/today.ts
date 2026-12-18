import "server-only";
import type { GalleryAlbum } from "@/lib/drive";
import { indiaBirthdayDate } from "@/lib/email-content";
import { firstName } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { tripPath } from "@/lib/trip-url";
import { splitRoster } from "@/lib/trips";

/*
 * "Today on Sanchari": what's new since a member last looked. A different trip photo every day,
 * the countdown to the next trip with who's going, and the week's news from the planner and trips.
 */

/** One photo a day from the trip albums, the same for everyone on that day. */
export function photoOfTheDay(albums: GalleryAlbum[], today = indiaBirthdayDate()) {
  const photos = albums.filter((a) => a.id !== "latest").flatMap((a) => a.images.map((image) => ({ image, album: a })));
  if (!photos.length) return null;
  const day = Math.floor(Date.UTC(today.year, today.month - 1, today.day) / 86_400_000);
  // A large prime step, so consecutive days land in different albums.
  const pick = photos[(day * 7919) % photos.length];
  return { src: pick.image.src[960], alt: pick.image.alt, album: pick.album.name, href: `/gallery?album=${encodeURIComponent(pick.album.id)}` };
}

/** The next trip with seats, and (for signed-in members) the first names of people going. */
export async function nextTripCountdown(signedIn: boolean) {
  const trip = await prisma.trip.findFirst({
    where: { status: { in: ["OPEN", "WAITLIST", "FULL"] }, startDate: { gte: new Date() } },
    orderBy: { startDate: "asc" },
    select: {
      id: true, slug: true, title: true, location: true, startDate: true, maxCapacity: true,
      registrations: { select: { id: true, createdAt: true, partySize: true, approvalStatus: true, user: { select: { name: true } } } },
    },
  });
  if (!trip) return null;
  const { confirmed } = splitRoster(trip.registrations, trip.maxCapacity);
  const going = confirmed.reduce((n, r) => n + (r.partySize ?? 1), 0);
  return {
    title: trip.title,
    location: trip.location,
    startDate: trip.startDate,
    href: tripPath(trip),
    going,
    seatsLeft: Math.max(0, trip.maxCapacity - going),
    names: signedIn ? confirmed.map((r) => firstName(r.user.name ?? "")).filter(Boolean).slice(0, 6) : [],
  };
}

export type WeekItem = { kind: "proposal" | "talk" | "open" | "feedback"; text: string; href: string };

/** The last seven days, in a few lines. */
export async function thisWeek(): Promise<WeekItem[]> {
  const since = new Date(Date.now() - 7 * 86_400_000);
  const [proposals, comments, opened, feedback] = await Promise.all([
    prisma.tripProposal.findMany({ where: { createdAt: { gte: since } }, orderBy: { createdAt: "desc" }, take: 3, select: { id: true, month: true, year: true, place: { select: { name: true } }, createdBy: { select: { name: true } } } }),
    prisma.proposalComment.count({ where: { createdAt: { gte: since } } }),
    prisma.trip.findMany({ where: { OR: [{ stage: "REGISTRATION", stageChangedAt: { gte: since } }, { status: "OPEN", createdAt: { gte: since } }] }, take: 2, select: { id: true, slug: true, title: true } }),
    prisma.feedbackResponse.count({ where: { createdAt: { gte: since } } }),
  ]);
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return [
    ...opened.map((t) => ({ kind: "open" as const, text: `Registrations opened: ${t.title}`, href: tripPath(t) })),
    ...proposals.map((p) => ({ kind: "proposal" as const, text: `${firstName(p.createdBy.name ?? "A member")} proposed ${p.place.name} for ${MONTHS[p.month - 1]}`, href: `/planner/${p.id}` })),
    ...(comments ? [{ kind: "talk" as const, text: `${comments} new comment${comments === 1 ? "" : "s"} in the trip planner`, href: "/planner" }] : []),
    ...(feedback ? [{ kind: "feedback" as const, text: `${feedback} member${feedback === 1 ? "" : "s"} shared trip feedback`, href: "/feedback" }] : []),
  ].slice(0, 5);
}
