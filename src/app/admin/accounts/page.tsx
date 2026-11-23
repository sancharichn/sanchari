import type { Metadata } from "next";
import { AccountsDashboard } from "@/components/admin/accounts-dashboard";
import { getAccountYears, getAccountsYear } from "@/lib/accounts-queries";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Organiser: accounts" };
export const dynamic = "force-dynamic";

export default async function AccountsPage({ searchParams }: { searchParams: { year?: string } }) {
  await requireAdmin();
  const years = await getAccountYears();
  const year = years.includes(Number(searchParams.year)) ? Number(searchParams.year) : years[0];
  const rows = await getAccountsYear(year);
  return <AccountsDashboard years={years} year={year} rows={rows} />;
}
