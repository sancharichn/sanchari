import type { Metadata } from "next";
import Link from "next/link";
import { ProposeDialog } from "@/components/planner/propose-dialog";
import { YearBoard } from "@/components/planner/year-board";
import { Button, buttonVariants } from "@/components/ui/button";
import { MONTHS, plannerYear } from "@/lib/planner";
import { getClashCandidates, getPlannerBoard } from "@/lib/planner-queries";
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
  const user = await getCurrentUserSafe();
  const [board, clashCandidates] = await Promise.all([getPlannerBoard(year, user?.id), getClashCandidates(year)]);
  // The ideas with the most people in, so the favourites stand out before the month-by-month view.
  const mostWanted = board.proposals
    .filter((p) => p.votes > 0 && p.status !== "NOT_THIS_YEAR")
    .sort((a, b) => b.votes - a.votes || a.month - b.month)
    .slice(0, 4);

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
            <ProposeDialog year={year} places={board.places} clashCandidates={clashCandidates} trigger={<Button size="lg">Propose a trip</Button>} />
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

      {mostWanted.length > 0 ? (
        <section aria-labelledby="wanted-heading" className="mt-10">
          <h2 id="wanted-heading" className="stretch-semiwide text-2xl font-bold">
            Most wanted
          </h2>
          <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {mostWanted.map((p, i) => (
              <li key={p.id}>
                <Link
                  href={`/planner/${p.id}`}
                  className="flex h-full items-center gap-4 rounded-panel border border-ridge bg-basalt p-4 transition-colors hover:border-signal/60"
                >
                  <span className="stretch-narrow text-4xl font-bold tabular-nums text-signal">
                    <span className="sr-only">Number {i + 1}: </span>
                    {p.votes}
                  </span>
                  <span>
                    <span className="block font-semibold text-mist">{p.place.name}</span>
                    <span className="block text-sm text-lichen">
                      {MONTHS[p.month - 1]}, {p.votes === 1 ? "1 person in" : `${p.votes} people in`}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <div className="mt-10">
        <YearBoard
          year={year}
          proposals={board.proposals}
          places={board.places}
          signedIn={Boolean(user)}
          clashCandidates={clashCandidates}
        />
      </div>
    </main>
  );
}
