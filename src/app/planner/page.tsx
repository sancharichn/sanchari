import type { Metadata } from "next";
import Link from "next/link";
import { ProposeDialog } from "@/components/planner/propose-dialog";
import { YearBoard } from "@/components/planner/year-board";
import { Button, buttonVariants } from "@/components/ui/button";
import { plannerYear } from "@/lib/planner";
import { getPlannerBoard } from "@/lib/planner-queries";
import { getCurrentUserSafe } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Trip planner",
  description: "Propose where and when Sanchari Chennai should travel next year, and weigh in on other members' ideas.",
};

export default async function PlannerPage({ searchParams }: { searchParams: { year?: string } }) {
  const defaultYear = plannerYear(new Date());
  const asked = Number(searchParams.year);
  // Only this year's planner and the next few are open; anything else falls back to the default.
  const year = Number.isInteger(asked) && asked >= defaultYear - 1 && asked <= defaultYear + 2 ? asked : defaultYear;
  const [user, board] = await Promise.all([getCurrentUserSafe(), getPlannerBoard(year)]);

  return (
    <main id="main" className="container py-14 md:py-20">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="stretch-wide text-4xl font-extrabold leading-none md:text-5xl">Trip planner {year}</h1>
          <p className="measure mt-5 text-lg text-lichen">
            Propose where and when we could travel, with dates if you have them. Organisers shortlist the favourites and
            plan them with everyone.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {user ? (
            <ProposeDialog year={year} places={board.places} trigger={<Button size="lg">Propose a trip</Button>} />
          ) : (
            <Link
              href={`/signin?callbackUrl=${encodeURIComponent(`/planner?year=${year}`)}`}
              className={buttonVariants({ size: "lg" })}
            >
              Sign in to propose a trip
            </Link>
          )}
        </div>
      </div>

      <nav aria-label="Planner year" className="mt-8 flex gap-2">
        {[defaultYear, defaultYear + 1].map((y) => (
          <Link
            key={y}
            href={`/planner?year=${y}`}
            aria-current={y === year ? "page" : undefined}
            className={
              y === year
                ? "inline-flex h-9 items-center rounded-full border border-signal bg-signal px-4 text-sm font-semibold text-night"
                : "inline-flex h-9 items-center rounded-full border border-ridge px-4 text-sm font-semibold text-mist hover:border-mist/40"
            }
          >
            {y}
          </Link>
        ))}
      </nav>

      <div className="mt-8">
        <YearBoard year={year} proposals={board.proposals} places={board.places} signedIn={Boolean(user)} />
      </div>
    </main>
  );
}
