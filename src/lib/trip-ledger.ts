/**
 * A trip's accounts under the "actual cost split": trip fees are advances, the real cost is
 * the expenses, and each booking's share of that cost is weighted by its travellers' price
 * bands (so a child pays proportionally less and an under-5 nothing). Organisers collect and
 * spend from their own accounts, so the ledger also tracks who is holding group money.
 * Everything is in integer paise.
 */
import { settleUp, type Transfer } from "./settle";

export type LedgerBooking = {
  registrationId: string;
  userId: string;
  /** One weight per traveller: their price-band fee in paise. Empty when the trip has no price. */
  weights: number[];
  /** Travellers in the booking (used when no prices are set). */
  partySize: number;
  /** False for bookings that paid but aren't travelling (withdrawn, waitlisted): they share no cost. */
  travelling?: boolean;
};
export type LedgerPayment = { registrationId: string; heldById: string; amountPaise: number };
export type LedgerExpense = { paidById: string; amountPaise: number; category: string };
export type LedgerHandover = { fromId: string; toId: string; amountPaise: number };

export type BookingAccount = {
  registrationId: string;
  userId: string;
  share: number;
  paid: number;
  /** paid − share: positive is a refund due to them, negative is still to collect. */
  balance: number;
};

export type HolderAccount = {
  userId: string;
  received: number;
  refunded: number;
  spent: number;
  handedIn: number;
  handedOut: number;
  /** Positive: group money sitting in their account. Negative: they're out of pocket. */
  holding: number;
};

/** Splits `total` across weights so the parts add up exactly (largest remainder, stable order). */
export function allocate(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0 || total === 0) return weights.map(() => 0);
  const exact = weights.map((w) => (total * w) / sum);
  const parts = exact.map((x) => Math.floor(x));
  let left = total - parts.reduce((a, b) => a + b, 0);
  const order = exact.map((x, i) => ({ i, r: x - Math.floor(x) })).sort((a, b) => b.r - a.r || a.i - b.i);
  for (let k = 0; left > 0; k = (k + 1) % order.length, left -= 1) parts[order[k].i] += 1;
  return parts;
}

export function tripLedger({
  bookings,
  payments,
  expenses,
  handovers = [],
}: {
  bookings: LedgerBooking[];
  payments: LedgerPayment[];
  expenses: LedgerExpense[];
  handovers?: LedgerHandover[];
}) {
  const totalCost = expenses.reduce((n, e) => n + e.amountPaise, 0);

  // Weight by price band when the trip has prices, otherwise one per traveller.
  const priced = bookings.some((b) => b.weights.some((w) => w > 0));
  const weights = bookings.map((b) =>
    b.travelling === false ? 0 : priced ? b.weights.reduce((a, w) => a + Math.max(0, w), 0) : Math.max(1, b.partySize),
  );
  const shares = allocate(totalCost, weights);

  const paidBy = new Map<string, number>();
  for (const p of payments) paidBy.set(p.registrationId, (paidBy.get(p.registrationId) ?? 0) + p.amountPaise);
  const members: BookingAccount[] = bookings.map((b, i) => {
    const paid = paidBy.get(b.registrationId) ?? 0;
    return { registrationId: b.registrationId, userId: b.userId, share: shares[i], paid, balance: paid - shares[i] };
  });

  const holders = new Map<string, HolderAccount>();
  const holder = (id: string) => {
    let h = holders.get(id);
    if (!h)
      holders.set(id, (h = { userId: id, received: 0, refunded: 0, spent: 0, handedIn: 0, handedOut: 0, holding: 0 }));
    return h;
  };
  for (const p of payments) {
    if (p.amountPaise >= 0) holder(p.heldById).received += p.amountPaise;
    else holder(p.heldById).refunded += -p.amountPaise;
  }
  for (const e of expenses) holder(e.paidById).spent += e.amountPaise;
  for (const h of handovers) {
    holder(h.fromId).handedOut += h.amountPaise;
    holder(h.toId).handedIn += h.amountPaise;
  }
  const holderList = [...holders.values()]
    .map((h) => ({ ...h, holding: h.received - h.refunded - h.spent - h.handedOut + h.handedIn }))
    .sort((a, b) => b.holding - a.holding || a.userId.localeCompare(b.userId));

  // Paybacks between organisers: whoever holds group money pays back whoever is out of pocket.
  const paybacks: Transfer[] = settleUp(
    // settleUp moves money from negative balances to positive ones; a holder owes, so flip the sign.
    holderList.map((h) => ({ userId: h.userId, paid: 0, share: 0, balance: -h.holding })),
  );

  const collected = payments.filter((p) => p.amountPaise > 0).reduce((n, p) => n + p.amountPaise, 0);
  const refunded = payments.filter((p) => p.amountPaise < 0).reduce((n, p) => n - p.amountPaise, 0);
  const toRefund = members.reduce((n, m) => n + Math.max(0, m.balance), 0);
  const toCollect = members.reduce((n, m) => n + Math.max(0, -m.balance), 0);
  const byCategory = [
    ...expenses.reduce(
      (m, e) => m.set(e.category, (m.get(e.category) ?? 0) + e.amountPaise),
      new Map<string, number>(),
    ),
  ]
    .map(([category, paise]) => ({ category, paise }))
    .sort((a, b) => b.paise - a.paise);

  return {
    totalCost,
    byCategory,
    collected,
    refunded,
    /** Fees kept so far, less the cost: positive means the group is holding more than it spent. */
    surplus: collected - refunded - totalCost,
    members,
    holders: holderList,
    paybacks,
    toRefund,
    toCollect,
    settled: toRefund === 0 && toCollect === 0 && holderList.every((h) => h.holding === 0),
  };
}

export type TripLedger = ReturnType<typeof tripLedger>;
