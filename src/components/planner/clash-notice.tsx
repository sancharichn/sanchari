import { CalendarClock } from "lucide-react";
import { findClashes, whenLabel, type ClashCandidate, type Span } from "@/lib/planner";

/** What else is on the calendar around these dates: other proposals and real trips. */
export function ClashNotice({ span, candidates, ignoreId }: { span: Span; candidates: ClashCandidate[]; ignoreId?: string }) {
  const clashes = findClashes(span, candidates, ignoreId);
  if (clashes.length === 0) {
    return (
      <p className="flex items-center gap-2 text-sm text-lichen">
        <CalendarClock className="size-4 shrink-0" aria-hidden="true" />
        Nothing else is planned around then yet.
      </p>
    );
  }
  const onDates = clashes.filter((c) => c.clash === "dates");
  return (
    <div className="rounded-[10px] border border-ember/50 p-3 text-sm" role="status">
      <p className="flex items-center gap-2 font-semibold text-mist">
        <CalendarClock className="size-4 shrink-0 text-ember" aria-hidden="true" />
        {onDates.length > 0
          ? `Clashes with ${onDates.length === 1 ? "1 plan" : `${onDates.length} plans`} on the same days`
          : "Other plans in the same month"}
      </p>
      <ul className="mt-2 grid gap-1 text-lichen">
        {clashes.slice(0, 6).map((c) => (
          <li key={c.id}>
            <span className="text-mist">{c.label}</span>, {c.kind === "trip" ? "trip" : "proposal"},{" "}
            {whenLabel(c).replace(/^Any/, "any")}
            {c.clash === "dates" ? " (same days)" : ""}
          </li>
        ))}
      </ul>
    </div>
  );
}
