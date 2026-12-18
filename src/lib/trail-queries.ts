import "server-only";
import { prisma } from "@/lib/prisma";
import { placeCoords, type Stamp } from "@/lib/trail-passport";
import { tripPath } from "@/lib/trip-url";
import { splitRoster } from "@/lib/trips";

/**
 * The trips a member travelled on, oldest first: their request was approved, they had a seat (not
 * the waitlist), the trip has ended, and they were checked in (or the trip kept no check-ins).
 */
export async function getTrailStamps(userId: string, now = new Date()): Promise<Stamp[]> {
  const mine = await prisma.tripRegistration.findMany({
    where: { userId, approvalStatus: "APPROVED", trip: { endDate: { lt: now }, status: { not: "DRAFT" } } },
    select: {
      id: true,
      checkedInCount: true,
      trip: {
        select: {
          id: true, slug: true, title: true, location: true, kind: true, startDate: true, endDate: true, maxCapacity: true,
          proposal: { select: { mapQuery: true } },
          registrations: { select: { id: true, createdAt: true, partySize: true, approvalStatus: true, checkedInCount: true } },
        },
      },
    },
  });
  return mine
    .filter(({ id, checkedInCount, trip }) => {
      if (!splitRoster(trip.registrations, trip.maxCapacity).confirmed.some((r) => r.id === id)) return false;
      const tripKeptCheckIns = trip.registrations.some((r) => r.checkedInCount > 0);
      return !tripKeptCheckIns || checkedInCount > 0;
    })
    .map(({ trip }) => ({
      tripId: trip.id,
      title: trip.title,
      location: trip.location,
      kind: trip.kind,
      startDate: trip.startDate,
      endDate: trip.endDate,
      href: tripPath(trip),
      coords: placeCoords(trip.location, trip.proposal?.mapQuery),
    }))
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
}

/** The member's next confirmed trip, for "your next stamp". */
export async function getNextTrip(userId: string, now = new Date()) {
  const next = await prisma.tripRegistration.findFirst({
    where: { userId, approvalStatus: "APPROVED", trip: { startDate: { gte: now }, status: { notIn: ["DRAFT", "ARCHIVED"] } } },
    orderBy: { trip: { startDate: "asc" } },
    select: { trip: { select: { id: true, slug: true, title: true, location: true, startDate: true } } },
  });
  return next ? { ...next.trip, href: tripPath(next.trip) } : null;
}
