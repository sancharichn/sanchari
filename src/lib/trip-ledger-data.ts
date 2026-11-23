import { toPaise } from "./format";
import { travellerCharges, type TripPrices } from "./operations";
import { tripLedger, type LedgerBooking } from "./trip-ledger";
import { splitRoster } from "./trips";

type Money = { toString(): string };
type Person = { id: string; name: string | null; email: string };

export type LedgerSource = TripPrices & {
  maxCapacity: number;
  registrations: Array<{
    id: string;
    createdAt: Date;
    partySize: number;
    approvalStatus: string;
    companions: unknown;
    pricingSnapshot: unknown;
    user: Person;
  }>;
  paymentEvents: Array<{ registrationId: string; amount: Money; heldById: string | null; recordedById: string }>;
  expenses: Array<{ amount: Money; paidById: string; category: string; paidBy?: { name: string | null; email: string } }>;
  handovers: Array<{ fromId: string; toId: string; amount: Money; from?: { name: string | null; email: string }; to?: { name: string | null; email: string } }>;
};

/**
 * Builds a trip's ledger from its records. Confirmed bookings share the cost; anyone else who
 * paid (withdrawn, waitlisted) is included for the money only. Older payments without a holder
 * count as held by whoever recorded them.
 */
export function ledgerForTrip(trip: LedgerSource, names: Map<string, string> = new Map()) {
  const confirmed = new Set(splitRoster(trip.registrations, trip.maxCapacity).confirmed.map((r) => r.id));
  const paidIds = new Set(trip.paymentEvents.map((p) => p.registrationId));
  const relevant = trip.registrations.filter((r) => confirmed.has(r.id) || paidIds.has(r.id));
  for (const r of trip.registrations) names.set(r.user.id, r.user.name ?? r.user.email);
  for (const e of trip.expenses) if (e.paidBy) names.set(e.paidById, e.paidBy.name ?? e.paidBy.email);
  for (const h of trip.handovers) {
    if (h.from) names.set(h.fromId, h.from.name ?? h.from.email);
    if (h.to) names.set(h.toId, h.to.name ?? h.to.email);
  }

  const bookings: LedgerBooking[] = relevant.map((r) => ({
    registrationId: r.id,
    userId: r.user.id,
    weights: travellerCharges(trip, r.user.name ?? r.user.email, r.companions, r.pricingSnapshot).map((c) => c.expected),
    partySize: r.partySize,
    travelling: confirmed.has(r.id),
  }));
  const ledger = tripLedger({
    bookings,
    payments: trip.paymentEvents.map((p) => ({ registrationId: p.registrationId, heldById: p.heldById ?? p.recordedById, amountPaise: toPaise(p.amount) })),
    expenses: trip.expenses.map((e) => ({ paidById: e.paidById, amountPaise: toPaise(e.amount), category: e.category })),
    handovers: trip.handovers.map((h) => ({ fromId: h.fromId, toId: h.toId, amountPaise: toPaise(h.amount) })),
  });
  const booking = new Map(relevant.map((r) => [r.id, r]));
  return {
    ledger,
    nameOf: (id: string) => names.get(id) ?? "Someone",
    bookingOf: (registrationId: string) => booking.get(registrationId),
    isTravelling: (registrationId: string) => confirmed.has(registrationId),
  };
}
