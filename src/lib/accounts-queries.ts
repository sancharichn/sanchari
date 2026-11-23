import "server-only";
import { prisma } from "@/lib/prisma";
import { ledgerForTrip } from "@/lib/trip-ledger-data";

const IST = "+05:30";
export const yearRange = (year: number) => ({ gte: new Date(`${year}-01-01T00:00:00${IST}`), lt: new Date(`${year + 1}-01-01T00:00:00${IST}`) });

const tripSelect = {
  id: true,
  title: true,
  startDate: true,
  endDate: true,
  status: true,
  maxCapacity: true,
  budgetEst: true,
  adultBudgetEst: true,
  childBudgetEst: true,
  under5BudgetEst: true,
  registrations: {
    select: { id: true, createdAt: true, partySize: true, approvalStatus: true, companions: true, pricingSnapshot: true, user: { select: { id: true, name: true, email: true } } },
  },
  paymentEvents: {
    select: {
      id: true,
      registrationId: true,
      amount: true,
      heldById: true,
      recordedById: true,
      method: true,
      reference: true,
      receivedAt: true,
      travellerName: true,
      registration: { select: { user: { select: { name: true, email: true } } } },
      heldBy: { select: { name: true, email: true } },
      recordedBy: { select: { name: true, email: true } },
    },
  },
  expenses: {
    select: { id: true, title: true, category: true, amount: true, paidById: true, spentAt: true, createdAt: true, receiptId: true, receiptUrl: true, paidBy: { select: { name: true, email: true } } },
  },
  handovers: {
    select: { id: true, fromId: true, toId: true, amount: true, method: true, reference: true, note: true, paidAt: true, from: { select: { name: true, email: true } }, to: { select: { name: true, email: true } } },
  },
} as const;

/** Every paid trip that starts in the year, with its ledger worked out. Meetups have no money. */
export async function getAccountsYear(year: number) {
  const trips = await prisma.trip.findMany({
    where: { kind: { not: "MEETUP" }, startDate: yearRange(year) },
    orderBy: { startDate: "asc" },
    select: tripSelect,
  });
  return trips.map((trip) => {
    const names = new Map<string, string>();
    for (const p of trip.paymentEvents) {
      const holder = p.heldBy ?? p.recordedBy;
      names.set(p.heldById ?? p.recordedById, holder.name ?? holder.email);
    }
    const built = ledgerForTrip(trip, names);
    return { trip, ...built, ended: trip.endDate.getTime() < Date.now() };
  });
}

export type AccountsYear = Awaited<ReturnType<typeof getAccountsYear>>;

/** Years that have paid trips, newest first, always including this year. */
export async function getAccountYears() {
  const rows = await prisma.trip.findMany({ where: { kind: { not: "MEETUP" } }, select: { startDate: true } });
  const thisYear = Number(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 4));
  const years = new Set([thisYear, ...rows.map((r) => Number(r.startDate.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 4)))]);
  return [...years].sort((a, b) => b - a);
}
