import { Check } from "lucide-react";
import type { MemberStep } from "@/lib/trip-journey";

/** A member's own steps for one trip (interested → requested → … → feedback) and what to do next. */
export function MemberJourney({ steps, next, compact = false }: { steps: MemberStep[]; next: string | null; compact?: boolean }) {
  return (
    <section aria-label="Your journey on this trip" className={compact ? "mt-3" : "mb-4 rounded-panel border border-ridge bg-basalt/80 p-4"}>
      {compact ? null : <p className="text-xs font-bold uppercase tracking-[.15em] text-signal">Your journey</p>}
      <ol className={`${compact ? "" : "mt-3"} flex items-start`}>
        {steps.map((s, i) => (
          <li key={s.id} aria-current={s.state === "current" ? "step" : undefined} className="relative flex min-w-0 flex-1 flex-col items-center text-center">
            {i > 0 ? <span aria-hidden="true" className={`absolute right-1/2 top-[9px] h-0.5 w-full ${s.state === "done" ? "bg-signal/70" : "bg-ridge"}`} /> : null}
            <span
              className={`relative grid size-5 place-items-center rounded-full border-2 ${
                s.state === "done" ? "border-signal bg-signal text-night" : s.state === "current" ? "border-signal bg-night" : "border-ridge bg-night"
              }`}
            >
              {s.state === "done" ? <Check className="size-3" strokeWidth={3} aria-hidden="true" /> : null}
            </span>
            <span className={`mt-1.5 w-full break-words leading-tight text-[10px] font-semibold sm:text-[11px] ${s.state === "todo" ? "text-lichen" : "text-mist"}`}>
              {s.label}
              <span className="sr-only">{s.state === "done" ? " (done)" : s.state === "current" ? " (now)" : ""}</span>
            </span>
          </li>
        ))}
      </ol>
      {next ? <p className={`${compact ? "mt-2 text-xs" : "mt-3 text-sm"} text-mist`}><span className="text-signal">Next: </span>{next}</p> : null}
    </section>
  );
}
