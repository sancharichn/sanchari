import { getAccountYears, getAccountsYear } from "@/lib/accounts-queries";
import { toCsv } from "@/lib/csv";
import { toDateInputValue } from "@/lib/format";
import { getAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * Every money movement for a year's trips, one row each, for the treasurer's spreadsheet.
 * Amounts are positive with a Direction column, so Excel never mistakes a minus sign for a formula.
 */
export async function GET(request: Request) {
  if (!(await getAdmin())) return new Response("Not found", { status: 404 });
  const years = await getAccountYears();
  const asked = Number(new URL(request.url).searchParams.get("year"));
  const year = years.includes(asked) ? asked : years[0];
  const rows = await getAccountsYear(year);

  const header = ["Date", "Trip", "Type", "Direction", "Amount INR", "Person", "Held by / paid by", "Category", "Description", "Method", "Reference"];
  const lines: Array<Array<string | number>> = [];
  const who = (p: { name: string | null; email: string } | null | undefined) => (p ? (p.name ?? p.email) : "");
  for (const { trip } of rows) {
    for (const p of trip.paymentEvents) {
      const amount = Number(p.amount);
      lines.push([
        toDateInputValue(p.receivedAt),
        trip.title,
        amount >= 0 ? "Trip fee received" : "Refund to member",
        amount >= 0 ? "In" : "Out",
        Math.abs(amount).toFixed(2),
        who(p.registration.user) + (p.travellerName ? ` (${p.travellerName})` : ""),
        who(p.heldBy ?? p.recordedBy),
        "",
        "",
        p.method,
        p.reference ?? "",
      ]);
    }
    for (const e of trip.expenses) {
      lines.push([toDateInputValue(e.spentAt ?? e.createdAt), trip.title, "Expense", "Out", Number(e.amount).toFixed(2), "", who(e.paidBy), e.category, e.title, "", e.receiptId ? "Receipt photo on site" : (e.receiptUrl ?? "No receipt")]);
    }
    for (const h of trip.handovers) {
      lines.push([toDateInputValue(h.paidAt), trip.title, "Payback between organisers", "Transfer", Number(h.amount).toFixed(2), `${who(h.from)} → ${who(h.to)}`, who(h.from), "", h.note ?? "", h.method, h.reference ?? ""]);
    }
  }
  lines.sort((a, b) => String(a[0]).localeCompare(String(b[0])) || String(a[1]).localeCompare(String(b[1])));

  return new Response(toCsv([header, ...lines]), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sanchari-accounts-${year}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
