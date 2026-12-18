import Link from "next/link";
import { Hand, MessageCircle, Plus, MapPin } from "lucide-react";
import { firstName } from "@/lib/format";
import { KIND_SHORT, MONTHS, PROPOSAL_STATUS_LABEL, whenLabel, type ClashCandidate } from "@/lib/planner";
import type { PlaceOption, ProposalItem } from "@/lib/planner-queries";
import { cn } from "@/lib/utils";
import { ProposeDialog } from "./propose-dialog";

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** Twelve months side by side, each holding the ideas proposed for it. */
export function YearBoard({
  year,
  proposals,
  places,
  signedIn,
  clashCandidates,
}: {
  year: number;
  proposals: ProposalItem[];
  places: PlaceOption[];
  signedIn: boolean;
  clashCandidates: ClashCandidate[];
}) {
  return (
    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {MONTHS.map((month, i) => {
        const items = proposals.filter((p) => p.month === i + 1);
        return (
          <li key={month} aria-labelledby={`m-${i + 1}`} className="flex flex-col rounded-panel border border-ridge bg-basalt p-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 id={`m-${i + 1}`} className="stretch-semiwide text-lg font-bold text-mist">
                {month}
              </h2>
              <span className="text-xs text-lichen">
                {items.length === 0 ? "No ideas yet" : items.length === 1 ? "1 idea" : `${items.length} ideas`}
              </span>
            </div>
            <ul className="mt-3 grid gap-2">
              {items.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/planner/${p.id}`}
                    className={cn(
                      "block rounded-[10px] border bg-night/60 p-3 transition-colors hover:border-signal/60",
                      p.status === "PLANNED" ? "border-signal/70" : "border-ridge",
                      p.status === "NOT_THIS_YEAR" && "border-dashed",
                    )}
                  >
                    <p className="flex items-center gap-1.5 font-semibold text-mist">
                      {p.place.name}
                      {p.mapUrl ? <MapPin className="size-3.5 shrink-0 text-signal" aria-label="Has a map location" /> : null}
                    </p>
                    <p className="mt-0.5 text-xs text-lichen">
                      {KIND_SHORT[p.kind]}, {lowerFirst(whenLabel({ year: p.year, month: p.month, start: p.start, end: p.end }))}
                    </p>
                    <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-lichen">
                      <span>by {firstName(p.proposer)}</span>
                      {p.votes > 0 ? (
                        <span className={cn("inline-flex items-center gap-1 font-semibold", p.joined ? "text-signal" : "text-mist")}>
                          <Hand className="size-3.5" aria-hidden="true" />
                          {p.votes} in{p.joined ? ", you too" : ""}
                        </span>
                      ) : null}
                      {p.comments > 0 ? (
                        <span className="inline-flex items-center gap-1">
                          <MessageCircle className="size-3.5" aria-hidden="true" />
                          {p.comments}
                          <span className="sr-only">{p.comments === 1 ? "comment" : "comments"}</span>
                        </span>
                      ) : null}
                      {p.status !== "NEW" ? (
                        <span
                          className={cn(
                            "rounded-full border px-2 py-0.5 font-semibold",
                            p.status === "PLANNED" ? "border-signal text-signal" : "border-ridge text-mist",
                          )}
                        >
                          {PROPOSAL_STATUS_LABEL[p.status]}
                        </span>
                      ) : null}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
            {signedIn ? (
              <div className="mt-auto pt-3">
                <ProposeDialog
                  year={year}
                  places={places}
                  defaultMonth={i + 1}
                  clashCandidates={clashCandidates}
                  trigger={
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-lichen transition-colors hover:text-signal"
                    >
                      <Plus className="size-4" aria-hidden="true" />
                      Propose for {month}
                    </button>
                  }
                />
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
