import Link from "next/link";
import { deleteExpense } from "@/actions/admin";
import { deleteHandover } from "@/actions/trip-accounts";
import { AddExpenseDialog } from "@/components/admin/add-expense-dialog";
import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
import { PaybackDialog } from "@/components/admin/payback-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatINR, paiseToRupees, toDateInputValue } from "@/lib/format";
import { receiptPath } from "@/lib/receipts";
import { ledgerForTrip, type LedgerSource } from "@/lib/trip-ledger-data";

type Money = { toString(): string };
type Trip = Omit<LedgerSource, "expenses" | "handovers"> & {
  id: string;
  endDate: Date;
  expenses: Array<{
    id: string;
    title: string;
    category: string;
    amount: Money;
    paidById: string;
    receiptUrl: string | null;
    receiptId: string | null;
    spentAt: Date | null;
    createdAt: Date;
    paidBy: { name: string | null; email: string };
  }>;
  handovers: Array<{
    id: string;
    fromId: string;
    toId: string;
    amount: Money;
    method: string;
    reference: string | null;
    note: string | null;
    paidAt: Date;
    from: { name: string | null; email: string };
    to: { name: string | null; email: string };
  }>;
};

const inr = (paise: number) => formatINR(paiseToRupees(paise));

/** The organiser's view of a trip's money: statement, members, organisers and expenses. */
export function TripAccountsPanel({ trip, payers, adminId }: { trip: Trip; payers: Array<{ id: string; label: string }>; adminId: string }) {
  const { ledger, nameOf, bookingOf, isTravelling } = ledgerForTrip(trip);
  const ended = trip.endDate.getTime() < Date.now();
  const held = ledger.collected - ledger.refunded - ledger.totalCost;
  const base = Math.max(ledger.collected, ledger.totalCost + ledger.refunded, 1);
  const segments = [
    { label: "Spent", paise: ledger.totalCost, className: "bg-signal" },
    { label: "Refunded", paise: ledger.refunded, className: "bg-sky-400" },
    held >= 0 ? { label: "Still held", paise: held, className: "bg-emerald-400" } : { label: "Shortfall", paise: -held, className: "bg-ember" },
  ];
  const holderPeople = Array.from(new Map([...payers, ...ledger.holders.map((h) => ({ id: h.userId, label: nameOf(h.userId) }))].map((p) => [p.id, p])).values());

  return (
    <div className="grid gap-12">
      {!ended ? (
        <p role="status" className="rounded-panel border border-signal/30 bg-signal/5 p-4 text-sm text-mist">
          <strong>Provisional.</strong> The trip hasn&apos;t finished, so each booking&apos;s share is based on the expenses logged so far. Trip fees are
          advances; the final cost is shared out once every expense is in.
        </p>
      ) : null}

      {/* Statement --------------------------------------------------------- */}
      <section aria-labelledby="statement-heading">
        <h2 id="statement-heading" className="stretch-semiwide text-xl font-bold">
          Statement
        </h2>
        <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-panel border border-ridge bg-ridge md:grid-cols-4">
          <Stat label="Fees collected" value={inr(ledger.collected)} />
          <Stat label="Spent" value={inr(ledger.totalCost)} />
          <Stat label="Refunded" value={inr(ledger.refunded)} />
          <Stat label={held >= 0 ? "Group money still held" : "Shortfall"} value={inr(Math.abs(held))} tone={held < 0 ? "warn" : "ok"} />
        </dl>
        <div className="mt-5">
          <div className="flex h-4 overflow-hidden rounded-full bg-night" aria-hidden="true">
            {segments.map((s) => (s.paise > 0 ? <div key={s.label} className={s.className} style={{ width: `${(s.paise / base) * 100}%` }} /> : null))}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-lichen">
            {segments.map((s) => (
              <li key={s.label} className="flex items-center gap-2">
                <span aria-hidden="true" className={`size-2.5 rounded-full ${s.className}`} />
                {s.label} {inr(s.paise)}
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Callout tone={ledger.toRefund ? "info" : "ok"} title="Refunds due to members" value={inr(ledger.toRefund)} note={ledger.toRefund ? "Record each refund on Operations → Fund collection." : "Nobody is owed a refund."} />
          <Callout tone={ledger.toCollect ? "warn" : "ok"} title="Still to collect from members" value={inr(ledger.toCollect)} note={ledger.toCollect ? "The trip cost more than some members have paid." : "Nobody owes anything."} />
        </div>
        {ledger.byCategory.length ? (
          <div className="mt-8">
            <h3 className="font-bold text-mist">Spending by category</h3>
            <table className="mt-3 w-full max-w-2xl text-sm">
              <thead className="sr-only">
                <tr>
                  <th>Category</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {ledger.byCategory.map((c) => (
                  <tr key={c.category}>
                    <td className="w-48 py-1.5 pr-3 text-mist">{c.category}</td>
                    <td className="py-1.5">
                      <div aria-hidden="true" className="h-2.5 rounded-full bg-night">
                        <div className="h-2.5 rounded-full bg-signal" style={{ width: `${(c.paise / ledger.totalCost) * 100}%` }} />
                      </div>
                    </td>
                    <td className="w-28 py-1.5 pl-3 text-right tabular-nums text-mist">{inr(c.paise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      {/* Members ----------------------------------------------------------- */}
      <section aria-labelledby="members-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="members-heading" className="stretch-semiwide text-xl font-bold">
              Members
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-lichen">
              Each booking&apos;s share of the real cost, weighted by price band (children pay less, under-5s nothing), against what they paid.
            </p>
          </div>
          <Link href={`/admin/trips/${trip.id}?tab=operations`} className="text-sm font-semibold text-signal underline underline-offset-4">
            Record a refund or payment
          </Link>
        </div>
        {ledger.members.length === 0 ? (
          <p className="mt-5 text-mist">No confirmed bookings yet.</p>
        ) : (
          <div className="mt-5">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Booking</TableHead>
                  <TableHead className="text-right">Share of cost</TableHead>
                  <TableHead className="text-right">Paid</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ledger.members.map((m) => {
                  const booking = bookingOf(m.registrationId);
                  return (
                    <TableRow key={m.registrationId}>
                      <TableCell>
                        <span className="font-semibold">{nameOf(m.userId)}</span>
                        <span className="ml-2 text-xs text-lichen">
                          {booking?.partySize ?? 1} traveller{(booking?.partySize ?? 1) === 1 ? "" : "s"}
                          {isTravelling(m.registrationId) ? "" : " · not travelling"}
                        </span>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{inr(m.share)}</TableCell>
                      <TableCell className="text-right tabular-nums">{inr(m.paid)}</TableCell>
                      <TableCell className={`text-right font-semibold tabular-nums ${m.balance > 0 ? "text-sky-300" : m.balance < 0 ? "text-ember" : "text-emerald-300"}`}>
                        {m.balance === 0 ? "Settled" : m.balance > 0 ? `Refund ${inr(m.balance)}` : `Collect ${inr(-m.balance)}`}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      {/* Organisers -------------------------------------------------------- */}
      <section aria-labelledby="organisers-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="organisers-heading" className="stretch-semiwide text-xl font-bold">
              Organisers&apos; accounts
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-lichen">Fees received into each person&apos;s UPI, less refunds, spending and paybacks.</p>
          </div>
          {holderPeople.length > 1 ? <PaybackDialog tripId={trip.id} people={holderPeople} /> : null}
        </div>
        {ledger.holders.length === 0 ? (
          <p className="mt-5 text-mist">No money has moved yet.</p>
        ) : (
          <div className="mt-5">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Person</TableHead>
                  <TableHead className="text-right">Received</TableHead>
                  <TableHead className="text-right">Refunded</TableHead>
                  <TableHead className="text-right">Spent</TableHead>
                  <TableHead className="text-right">Paybacks</TableHead>
                  <TableHead className="text-right">Position</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ledger.holders.map((h) => (
                  <TableRow key={h.userId}>
                    <TableCell className="font-semibold">{nameOf(h.userId)}</TableCell>
                    <TableCell className="text-right tabular-nums">{inr(h.received)}</TableCell>
                    <TableCell className="text-right tabular-nums">{inr(h.refunded)}</TableCell>
                    <TableCell className="text-right tabular-nums">{inr(h.spent)}</TableCell>
                    <TableCell className="text-right tabular-nums text-lichen">
                      {h.handedIn || h.handedOut ? `+${inr(h.handedIn)} / −${inr(h.handedOut)}` : "—"}
                    </TableCell>
                    <TableCell className={`text-right font-semibold tabular-nums ${h.holding > 0 ? "text-emerald-300" : h.holding < 0 ? "text-ember" : "text-lichen"}`}>
                      {h.holding === 0 ? "Square" : h.holding > 0 ? `Holding ${inr(h.holding)}` : `Out of pocket ${inr(-h.holding)}`}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {ledger.paybacks.length ? (
          <div className="mt-6 rounded-panel border border-ridge bg-basalt p-5">
            <h3 className="font-bold text-mist">Suggested paybacks</h3>
            <p className="mt-1 text-sm text-lichen">So nobody stays out of pocket. Record each one once the money is sent.</p>
            <ul className="mt-4 divide-y divide-ridge">
              {ledger.paybacks.map((t) => (
                <li key={`${t.from}-${t.to}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span>
                    <span className="font-semibold">{nameOf(t.from)}</span> pays <span className="font-semibold">{nameOf(t.to)}</span>{" "}
                    <span className="stretch-narrow ml-1 text-lg font-bold tabular-nums">{inr(t.amount)}</span>
                  </span>
                  <PaybackDialog
                    tripId={trip.id}
                    people={holderPeople}
                    label="Mark as paid"
                    variant="default"
                    suggestion={{ fromId: t.from, toId: t.to, amount: paiseToRupees(t.amount).toFixed(2) }}
                  />
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {trip.handovers.length ? (
          <div className="mt-6">
            <h3 className="font-bold text-mist">Paybacks recorded</h3>
            <ul className="mt-3 divide-y divide-ridge border-y border-ridge">
              {trip.handovers.map((h) => (
                <li key={h.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <span>
                    {formatDate(h.paidAt)} · <span className="font-semibold">{h.from.name ?? h.from.email}</span> paid{" "}
                    <span className="font-semibold">{h.to.name ?? h.to.email}</span> by {h.method}
                    {h.reference ? ` (${h.reference})` : ""}
                    {h.note ? <span className="text-lichen"> · {h.note}</span> : null}
                  </span>
                  <span className="flex items-center gap-3">
                    <strong className="tabular-nums">{formatINR(h.amount)}</strong>
                    <ConfirmActionButton
                      label="Remove"
                      title="Remove this payback?"
                      description={`${formatINR(h.amount)} from ${h.from.name ?? h.from.email} to ${h.to.name ?? h.to.email}. Only remove it if it was recorded by mistake.`}
                      confirmLabel="Remove payback"
                      pendingLabel="Removing…"
                      variant="ghost"
                      action={deleteHandover.bind(null, h.id)}
                    />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {/* Expenses ---------------------------------------------------------- */}
      <section aria-labelledby="expenses-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="expenses-heading" className="stretch-semiwide text-xl font-bold">
              Expenses
            </h2>
            <p className="mt-1 text-sm text-lichen">Every cost of the trip and whose money paid for it. Travellers on the trip can see this list.</p>
          </div>
          <AddExpenseDialog tripId={trip.id} payers={payers} defaultPayerId={adminId} />
        </div>
        {trip.expenses.length === 0 ? (
          <p className="mt-5 text-mist">No expenses logged yet.</p>
        ) : (
          <div className="mt-5">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Paid on</TableHead>
                  <TableHead>What for</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Paid by</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Receipt</TableHead>
                  <TableHead>
                    <span className="sr-only">Edit or delete</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {trip.expenses.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="whitespace-nowrap text-lichen">{formatDate(e.spentAt ?? e.createdAt)}</TableCell>
                    <TableCell className="min-w-48 font-semibold">{e.title}</TableCell>
                    <TableCell className="whitespace-nowrap">{e.category}</TableCell>
                    <TableCell className="whitespace-nowrap">{e.paidBy.name ?? e.paidBy.email}</TableCell>
                    <TableCell className="stretch-narrow whitespace-nowrap text-right text-base font-semibold tabular-nums">{formatINR(e.amount)}</TableCell>
                    <TableCell>
                      {e.receiptId ? (
                        <a href={receiptPath(e.receiptId)} target="_blank" rel="noopener noreferrer" className="text-signal underline-offset-4 hover:underline">
                          Photo
                        </a>
                      ) : e.receiptUrl ? (
                        <a href={e.receiptUrl} target="_blank" rel="noopener noreferrer" className="text-signal underline-offset-4 hover:underline">
                          Open
                        </a>
                      ) : (
                        <span className="text-ember">Missing</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <AddExpenseDialog
                        tripId={trip.id}
                        payers={payers}
                        defaultPayerId={adminId}
                        expense={{ id: e.id, title: e.title, category: e.category, amount: e.amount.toString(), paidById: e.paidById, receiptUrl: e.receiptUrl, receiptId: e.receiptId, spentDate: toDateInputValue(e.spentAt ?? e.createdAt) }}
                      />
                      <ConfirmActionButton
                        label="Delete"
                        title="Delete this expense?"
                        description={`${e.title}, ${formatINR(e.amount)}. Everyone's share is recalculated without it.`}
                        confirmLabel="Delete expense"
                        pendingLabel="Deleting…"
                        variant="ghost"
                        action={deleteExpense.bind(null, e.id)}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "ok" | "warn" }) {
  return (
    <div className="bg-basalt p-5">
      <dt className="text-sm text-lichen">{label}</dt>
      <dd className={`stretch-narrow mt-2 text-2xl font-bold tabular-nums md:text-3xl ${tone === "warn" ? "text-ember" : "text-mist"}`}>{value}</dd>
    </div>
  );
}

function Callout({ title, value, note, tone }: { title: string; value: string; note: string; tone: "ok" | "warn" | "info" }) {
  const border = tone === "warn" ? "border-ember/50 bg-ember/5" : tone === "info" ? "border-sky-400/40 bg-sky-400/5" : "border-ridge bg-basalt";
  return (
    <div className={`rounded-panel border p-5 ${border}`}>
      <p className="text-sm text-lichen">{title}</p>
      <p className="stretch-narrow mt-1 text-2xl font-bold tabular-nums text-mist">{value}</p>
      <p className="mt-1 text-sm text-lichen">{note}</p>
    </div>
  );
}
