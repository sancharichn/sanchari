import { formatDate, formatINR, paiseToRupees } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { receiptPath } from "@/lib/receipts";
import { ledgerForTrip, type LedgerSource } from "@/lib/trip-ledger-data";

const inr = (paise: number) => formatINR(paiseToRupees(paise));

/**
 * A traveller's view of the trip's money: every expense, their share of the real cost, what
 * they paid and what's left. Other members' payments stay private.
 */
export async function TripAccounts({ tripId, viewerId }: { tripId: string; viewerId: string }) {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    select: {
      endDate: true,
      maxCapacity: true,
      budgetEst: true,
      adultBudgetEst: true,
      childBudgetEst: true,
      under5BudgetEst: true,
      registrations: {
        select: { id: true, createdAt: true, partySize: true, approvalStatus: true, companions: true, pricingSnapshot: true, user: { select: { id: true, name: true, email: true } } },
      },
      paymentEvents: { where: { registration: { userId: viewerId } }, select: { registrationId: true, amount: true, heldById: true, recordedById: true } },
      expenses: {
        orderBy: [{ spentAt: "asc" }, { createdAt: "asc" }],
        select: { id: true, title: true, category: true, amount: true, paidById: true, receiptId: true, receiptUrl: true, spentAt: true, createdAt: true, paidBy: { select: { name: true, email: true } } },
      },
    },
  });
  if (!trip || trip.expenses.length === 0) return null;
  return <TripAccountsView trip={trip} viewerId={viewerId} />;
}

type ViewTrip = Omit<LedgerSource, "handovers" | "expenses"> & {
  endDate: Date;
  expenses: Array<{
    id: string;
    title: string;
    category: string;
    amount: { toString(): string };
    paidById: string;
    receiptId: string | null;
    spentAt: Date | null;
    createdAt: Date;
    paidBy: { name: string | null; email: string };
  }>;
};

/** The section itself, given the trip's records (separate from loading so it can be previewed). */
export function TripAccountsView({ trip, viewerId }: { trip: ViewTrip; viewerId: string }) {
  const { ledger } = ledgerForTrip({ ...trip, handovers: [] });
  const mine = ledger.members.find((m) => trip.registrations.some((r) => r.id === m.registrationId && r.user.id === viewerId));
  const myBooking = trip.registrations.find((r) => r.user.id === viewerId);
  const ended = trip.endDate.getTime() < Date.now();

  return (
    <section aria-labelledby="accounts-heading">
      <h2 id="accounts-heading" className="stretch-semiwide text-2xl font-bold">
        Trip money
      </h2>
      <p className="measure mt-3 text-lichen">
        Your trip fee is an advance. The real cost is every expense below, shared by price band (children pay less, under-5s nothing).
        {ended ? "" : " The trip isn't over yet, so these figures will change as expenses come in."}
      </p>

      <dl className="mt-8 grid max-w-3xl grid-cols-2 gap-6 sm:grid-cols-4">
        <Figure label="Total spent" value={inr(ledger.totalCost)} />
        {mine ? (
          <>
            <Figure label={`Your share${myBooking && myBooking.partySize > 1 ? `, ${myBooking.partySize} travellers` : ""}`} value={inr(mine.share)} />
            <Figure label="You paid" value={inr(mine.paid)} />
            <Figure
              label={mine.balance > 0 ? "Refund due to you" : mine.balance < 0 ? "Still to pay" : "Balance"}
              value={mine.balance === 0 ? "Settled" : inr(Math.abs(mine.balance))}
              tone={mine.balance > 0 ? "refund" : mine.balance < 0 ? "due" : undefined}
            />
          </>
        ) : null}
      </dl>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h3 className="font-bold text-mist">By category</h3>
          <ul className="mt-4 grid gap-3">
            {ledger.byCategory.map((c) => (
              <li key={c.category}>
                <div className="flex justify-between text-sm">
                  <span className="text-mist">{c.category}</span>
                  <span className="tabular-nums text-lichen">{inr(c.paise)}</span>
                </div>
                <div aria-hidden="true" className="mt-1 h-2 rounded-full bg-night">
                  <div className="h-2 rounded-full bg-signal" style={{ width: `${(c.paise / ledger.totalCost) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="font-bold text-mist">Every expense</h3>
          <ul className="mt-4 divide-y divide-ridge border-y border-ridge">
            {trip.expenses.map((e) => (
              <li key={e.id} className="flex items-start justify-between gap-4 py-3 text-sm">
                <div>
                  <p className="font-semibold text-mist">{e.title}</p>
                  <p className="mt-0.5 text-xs text-lichen">
                    {formatDate(e.spentAt ?? e.createdAt)} · {e.category} · paid by {e.paidBy.name ?? "an organiser"}
                    {e.receiptId ? (
                      <>
                        {" · "}
                        <a href={receiptPath(e.receiptId)} target="_blank" rel="noopener noreferrer" className="text-signal underline underline-offset-4">
                          receipt
                        </a>
                      </>
                    ) : null}
                  </p>
                </div>
                <span className="shrink-0 font-semibold tabular-nums text-mist">{formatINR(e.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Figure({ label, value, tone }: { label: string; value: string; tone?: "refund" | "due" }) {
  return (
    <div>
      <dt className="text-sm text-lichen">{label}</dt>
      <dd className={`stretch-narrow mt-1 text-3xl font-bold tabular-nums ${tone === "refund" ? "text-sky-300" : tone === "due" ? "text-ember" : "text-mist"}`}>{value}</dd>
    </div>
  );
}
