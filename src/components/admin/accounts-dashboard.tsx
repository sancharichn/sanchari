import Link from "next/link";
import { Download } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateRange, formatINR, paiseToRupees } from "@/lib/format";
import type { ledgerForTrip } from "@/lib/trip-ledger-data";

const inr = (paise: number) => formatINR(paiseToRupees(paise));

type Row = ReturnType<typeof ledgerForTrip> & {
  ended: boolean;
  trip: {
    id: string;
    title: string;
    startDate: Date;
    endDate: Date;
    expenses: Array<{ receiptId: string | null; receiptUrl: string | null }>;
  };
};

/** The all-trips accounts console for one year. */
export function AccountsDashboard({ years, year, rows }: { years: number[]; year: number; rows: Row[] }) {
  const sum = (pick: (r: (typeof rows)[number]) => number) => rows.reduce((n, r) => n + pick(r), 0);
  const collected = sum((r) => r.ledger.collected);
  const spent = sum((r) => r.ledger.totalCost);
  const refunded = sum((r) => r.ledger.refunded);
  const toRefund = sum((r) => r.ledger.toRefund);
  const toCollect = sum((r) => r.ledger.toCollect);
  const owedToOrganisers = sum((r) => r.ledger.holders.reduce((n, h) => n + Math.max(0, -h.holding), 0));

  // Across the year: who is holding group money, and who is still out of pocket.
  const people = new Map<string, { name: string; holding: number; trips: number }>();
  for (const r of rows) {
    for (const h of r.ledger.holders) {
      if (h.holding === 0) continue;
      const p = people.get(h.userId) ?? { name: r.nameOf(h.userId), holding: 0, trips: 0 };
      p.holding += h.holding;
      p.trips += 1;
      people.set(h.userId, p);
    }
  }
  const holders = [...people.values()].sort((a, b) => b.holding - a.holding);

  const categories = new Map<string, number>();
  for (const r of rows) for (const c of r.ledger.byCategory) categories.set(c.category, (categories.get(c.category) ?? 0) + c.paise);
  const byCategory = [...categories].sort((a, b) => b[1] - a[1]);
  const maxTrip = Math.max(1, ...rows.map((r) => Math.max(r.ledger.collected, r.ledger.totalCost)));

  return (
    <main id="main" className="container py-10 md:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="stretch-semiwide text-3xl font-bold">Accounts</h1>
          <p className="measure mt-2 text-lichen">
            Every paid trip starting in {year}: fees collected as advances, the real cost, refunds, and who is holding group money.
          </p>
        </div>
        <a href={`/admin/accounts/export.csv?year=${year}`} className={buttonVariants({ variant: "outline" })}>
          <Download className="size-4" aria-hidden="true" />
          Download {year} for Excel
        </a>
      </div>

      <nav aria-label="Year" className="mt-6 flex flex-wrap gap-2">
        {years.map((y) => (
          <Link
            key={y}
            href={`/admin/accounts?year=${y}`}
            aria-current={y === year ? "page" : undefined}
            className={buttonVariants({ size: "sm", variant: y === year ? "default" : "outline" })}
          >
            {y}
          </Link>
        ))}
      </nav>

      <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-panel border border-ridge bg-ridge md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Fees collected" value={inr(collected)} />
        <Stat label="Spent" value={inr(spent)} />
        <Stat label="Refunded" value={inr(refunded)} />
        <Stat label="Refunds still due" value={inr(toRefund)} tone={toRefund ? "info" : undefined} />
        <Stat label="Still to collect" value={inr(toCollect)} tone={toCollect ? "warn" : undefined} />
        <Stat label="Owed to organisers" value={inr(owedToOrganisers)} tone={owedToOrganisers ? "warn" : undefined} />
      </dl>

      {rows.length === 0 ? (
        <p className="mt-10 text-mist">No paid trips start in {year}.</p>
      ) : (
        <>
          <div className="mt-12 grid gap-10 xl:grid-cols-[1.5fr_1fr]">
            <section aria-labelledby="by-trip-heading">
              <h2 id="by-trip-heading" className="stretch-semiwide text-xl font-bold">
                Collected and spent, by trip
              </h2>
              <ul className="mt-5 grid gap-4">
                {rows.map((r) => (
                  <li key={r.trip.id}>
                    <p className="text-sm font-semibold text-mist">{r.trip.title}</p>
                    <div className="mt-1.5 grid gap-1" aria-hidden="true">
                      <div className="h-2.5 rounded-full bg-emerald-400" style={{ width: `${(r.ledger.collected / maxTrip) * 100}%` }} />
                      <div className="h-2.5 rounded-full bg-signal" style={{ width: `${(r.ledger.totalCost / maxTrip) * 100}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-lichen">
                      Collected {inr(r.ledger.collected)} · spent {inr(r.ledger.totalCost)}
                    </p>
                  </li>
                ))}
              </ul>
              <p className="mt-4 flex gap-5 text-xs text-lichen">
                <span className="flex items-center gap-2">
                  <span aria-hidden="true" className="size-2.5 rounded-full bg-emerald-400" />
                  Collected
                </span>
                <span className="flex items-center gap-2">
                  <span aria-hidden="true" className="size-2.5 rounded-full bg-signal" />
                  Spent
                </span>
              </p>
            </section>

            <div className="grid content-start gap-10">
              <section aria-labelledby="cat-heading">
                <h2 id="cat-heading" className="stretch-semiwide text-xl font-bold">
                  Spending by category
                </h2>
                <ul className="mt-5 grid gap-3">
                  {byCategory.map(([category, paise]) => (
                    <li key={category}>
                      <div className="flex justify-between text-sm">
                        <span className="text-mist">{category}</span>
                        <span className="tabular-nums text-lichen">
                          {inr(paise)} · {spent ? Math.round((paise / spent) * 100) : 0}%
                        </span>
                      </div>
                      <div aria-hidden="true" className="mt-1 h-2 rounded-full bg-night">
                        <div className="h-2 rounded-full bg-signal" style={{ width: `${spent ? (paise / spent) * 100 : 0}%` }} />
                      </div>
                    </li>
                  ))}
                  {byCategory.length === 0 ? <li className="text-mist">No expenses yet.</li> : null}
                </ul>
              </section>

              <section aria-labelledby="holders-heading">
                <h2 id="holders-heading" className="stretch-semiwide text-xl font-bold">
                  Who holds the money
                </h2>
                <p className="mt-1 text-sm text-lichen">Across {year}&apos;s trips, after refunds, spending and paybacks.</p>
                {holders.length ? (
                  <ul className="mt-4 divide-y divide-ridge border-y border-ridge">
                    {holders.map((h) => (
                      <li key={h.name} className="flex justify-between gap-3 py-2.5 text-sm">
                        <span className="text-mist">
                          {h.name} <span className="text-xs text-lichen">· {h.trips} trip{h.trips === 1 ? "" : "s"}</span>
                        </span>
                        <span className={`font-semibold tabular-nums ${h.holding > 0 ? "text-emerald-300" : "text-ember"}`}>
                          {h.holding > 0 ? `Holding ${inr(h.holding)}` : `Owed ${inr(-h.holding)}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-mist">Everyone is square.</p>
                )}
              </section>
            </div>
          </div>

          <section aria-labelledby="trips-heading" className="mt-14">
            <h2 id="trips-heading" className="stretch-semiwide text-xl font-bold">
              Trips
            </h2>
            <div className="mt-5">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Trip</TableHead>
                    <TableHead className="text-right">Collected</TableHead>
                    <TableHead className="text-right">Spent</TableHead>
                    <TableHead className="text-right">Refunds due</TableHead>
                    <TableHead className="text-right">To collect</TableHead>
                    <TableHead className="text-right">Paybacks pending</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => {
                    const pending = r.ledger.paybacks.reduce((n, t) => n + t.amount, 0);
                    const missingReceipts = r.trip.expenses.filter((e) => !e.receiptId && !e.receiptUrl).length;
                    const status = !r.ended
                      ? { label: "In progress", className: "border-ridge text-lichen" }
                      : r.ledger.settled
                        ? { label: "Settled", className: "border-emerald-400/40 text-emerald-200" }
                        : { label: "Needs settling", className: "border-signal/50 text-signal" };
                    return (
                      <TableRow key={r.trip.id}>
                        <TableCell>
                          <Link href={`/admin/trips/${r.trip.id}?tab=accounts`} className="font-semibold text-mist underline-offset-4 hover:text-signal hover:underline">
                            {r.trip.title}
                          </Link>
                          <span className="block text-xs text-lichen">
                            {formatDateRange(r.trip.startDate, r.trip.endDate)}
                            {missingReceipts ? ` · ${missingReceipts} receipt${missingReceipts === 1 ? "" : "s"} missing` : ""}
                          </span>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{inr(r.ledger.collected)}</TableCell>
                        <TableCell className="text-right tabular-nums">{inr(r.ledger.totalCost)}</TableCell>
                        <TableCell className="text-right tabular-nums">{r.ledger.toRefund ? inr(r.ledger.toRefund) : "—"}</TableCell>
                        <TableCell className="text-right tabular-nums">{r.ledger.toCollect ? inr(r.ledger.toCollect) : "—"}</TableCell>
                        <TableCell className="text-right tabular-nums">{pending ? inr(pending) : "—"}</TableCell>
                        <TableCell>
                          <span className={`whitespace-nowrap rounded-full border px-3 py-1 text-xs ${status.className}`}>{status.label}</span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </section>
        </>
      )}
    </main>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "warn" | "info" }) {
  return (
    <div className="bg-basalt p-5">
      <dt className="text-sm text-lichen">{label}</dt>
      <dd className={`stretch-narrow mt-2 text-2xl font-bold tabular-nums ${tone === "warn" ? "text-ember" : tone === "info" ? "text-sky-300" : "text-mist"}`}>{value}</dd>
    </div>
  );
}
