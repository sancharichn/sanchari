"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Check, Circle, Copy, Lock, Mail, MessageCircle } from "lucide-react";
import { moveTripStage } from "@/actions/trip-journey";
import { FormMessage, useActionRunner } from "@/components/forms/use-action-runner";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/form";
import { STAGE_EMAIL_AUDIENCE } from "@/lib/stage-messages";
import { STAGE_INFO, TRIP_STAGES, canEnter, nextStage, stageIndex, type JourneyCheck, type TripStage } from "@/lib/trip-journey";

export type PaymentNudge = { name: string; number: string; text: string };

/**
 * The trip's journey for organisers: where it is, what's left before the next stage, the message
 * to send, and the button that moves it on. Moving on changes the trip's status on the site and
 * emails the right members once.
 */
export function TripJourneyPanel({
  tripId,
  stage,
  checks,
  started,
  ended,
  whatsapp,
  nudges,
  audience,
}: {
  tripId: string;
  stage: TripStage;
  checks: JourneyCheck[];
  started: boolean;
  ended: boolean;
  /** The ready-written WhatsApp message for each stage. */
  whatsapp: Record<TripStage, string>;
  nudges: PaymentNudge[];
  /** How many people each stage's email would reach. */
  audience: { interested: number; travellers: number };
}) {
  const next = nextStage(stage);
  const [target, setTarget] = useState<TripStage>(next ?? stage);
  const [notify, setNotify] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [copied, setCopied] = useState(false);
  const { pending, result, run } = useActionRunner();

  const open = checks.filter((c) => !c.done);
  const blocked = canEnter(target, { started, ended });
  const forward = stageIndex(target) > stageIndex(stage);
  const emailTo = STAGE_EMAIL_AUDIENCE[target];
  const emailCount = emailTo ? audience[emailTo] : 0;
  const message = whatsapp[stage];
  const waLink = useMemo(() => `https://wa.me/?text=${encodeURIComponent(message)}`, [message]);

  function move() {
    if (forward && open.length && !confirming) {
      setConfirming(true);
      return;
    }
    setConfirming(false);
    void run(() => moveTripStage(tripId, target, notify && forward && Boolean(emailTo)));
  }

  return (
    <section aria-labelledby="journey-heading" className="mt-8 overflow-hidden rounded-panel border border-signal/30 bg-[linear-gradient(135deg,rgba(216,201,104,.08),rgba(17,31,34,.85))]">
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-signal">Trip journey</p>
            <h2 id="journey-heading" className="mt-1 text-2xl font-bold text-mist">
              {STAGE_INFO[stage].label}
            </h2>
          </div>
          <p className="text-sm text-lichen">
            Stage {stageIndex(stage) + 1} of {TRIP_STAGES.length}
          </p>
        </div>

        <ol className="mt-5 grid grid-cols-4 gap-1.5 sm:grid-cols-8" aria-label="Stages">
          {TRIP_STAGES.map((s, i) => {
            const state = i < stageIndex(stage) ? "done" : s === stage ? "current" : "todo";
            return (
              <li key={s} aria-current={state === "current" ? "step" : undefined} className="min-w-0">
                <div className={`h-1.5 rounded-full ${state === "done" ? "bg-signal/70" : state === "current" ? "bg-signal" : "bg-ridge"}`} />
                <p className={`mt-1.5 truncate text-[11px] font-semibold ${state === "current" ? "text-signal" : state === "done" ? "text-mist" : "text-lichen"}`}>
                  {STAGE_INFO[s].short}
                </p>
              </li>
            );
          })}
        </ol>

        <p className="mt-5 max-w-3xl text-sm leading-6 text-lichen">{STAGE_INFO[stage].organiser}</p>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-px bg-ridge lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="bg-basalt/90 p-5 sm:p-6">
          <h3 className="font-bold text-mist">Before moving on</h3>
          {checks.length ? (
            <ul className="mt-3 grid gap-2">
              {checks.map((c) => (
                <li key={c.id} className="flex items-center gap-3 text-sm">
                  {c.done ? (
                    <Check className="size-4 shrink-0 text-signal" aria-label="Done" />
                  ) : c.blocking ? (
                    <Lock className="size-4 shrink-0 text-lichen" aria-label="Waiting for the date" />
                  ) : (
                    <Circle className="size-4 shrink-0 text-lichen" aria-label="Open" />
                  )}
                  <span className={c.done ? "text-mist" : "text-lichen"}>{c.label}</span>
                  {!c.done && c.tab ? (
                    <Link href={`/admin/trips/${tripId}?tab=${c.tab}#tabs`} className="ml-auto shrink-0 text-xs font-semibold text-signal underline underline-offset-4">
                      Fix
                    </Link>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-lichen">Nothing left: this is the last stage.</p>
          )}

          <div className="mt-6 border-t border-ridge pt-5">
            <label htmlFor="journey-target" className="text-sm font-semibold text-mist">
              Move the trip to
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              <div className="min-w-0 flex-1 basis-44">
                <NativeSelect id="journey-target" value={target} onChange={(e) => { setTarget(e.target.value as TripStage); setConfirming(false); }}>
                  {TRIP_STAGES.map((s) => (
                    <option key={s} value={s} disabled={s === stage}>
                      {STAGE_INFO[s].label}
                      {s === next ? " (next)" : ""}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <Button type="button" onClick={move} disabled={pending || target === stage || Boolean(blocked)}>
                {pending ? "Moving…" : confirming ? "Move anyway" : "Move"}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
            {blocked ? <p className="mt-2 text-sm text-lichen">{blocked}</p> : null}
            {confirming ? (
              <p role="alert" className="mt-2 text-sm text-signal">
                {open.length} item{open.length === 1 ? " is" : "s are"} still open above. Press again to move on anyway.
              </p>
            ) : null}
            {forward && emailTo ? (
              <label className="mt-3 flex items-start gap-2 text-sm text-mist">
                <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="mt-1 size-4 accent-[#E6D65C]" />
                <span>
                  <Mail className="mr-1 inline size-4 text-signal" aria-hidden="true" />
                  Email {emailCount} {emailTo === "interested" ? "interested member" : "traveller"}
                  {emailCount === 1 ? "" : "s"} about {STAGE_INFO[target].label.toLowerCase()}
                  <span className="block text-xs text-lichen">Each person gets this stage&apos;s email only once.</span>
                </span>
              </label>
            ) : null}
            <div className="mt-2">
              <FormMessage result={result} />
            </div>
          </div>
        </div>

        <div className="bg-basalt/90 p-5 sm:p-6">
          <h3 className="flex items-center gap-2 font-bold text-mist">
            <MessageCircle className="size-4 text-signal" aria-hidden="true" />
            WhatsApp message for this stage
          </h3>
          <p className="mt-1 text-xs text-lichen">Check it, then send it to the trip group with one tap.</p>
          <pre className="mt-3 max-h-56 overflow-auto whitespace-pre-wrap break-words [overflow-wrap:anywhere] rounded-lg border border-ridge bg-night/60 p-3 font-sans text-sm leading-6 text-mist">{message}</pre>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={waLink} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#25D366] px-4 text-sm font-bold text-[#07140f]">
              <MessageCircle className="size-4" aria-hidden="true" /> Send on WhatsApp
            </a>
            <Button type="button" variant="outline" onClick={() => void navigator.clipboard.writeText(message).then(() => setCopied(true)).catch(() => setCopied(false))}>
              <Copy className="size-4" aria-hidden="true" />
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
          {nudges.length ? (
            <details className="mt-5 rounded-xl border border-ridge bg-night/45 p-4">
              <summary className="cursor-pointer text-sm font-bold text-mist">Payment reminders ({nudges.length})</summary>
              <p className="mt-2 text-xs text-lichen">Members who opted in to WhatsApp and still owe money. Each opens a ready chat.</p>
              <div className="mt-3 grid gap-2">
                {nudges.map((n) => (
                  <a key={n.number + n.name} href={`https://wa.me/${n.number}?text=${encodeURIComponent(n.text)}`} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-ridge px-3 text-sm font-semibold text-mist hover:border-signal">
                    <span className="truncate">{n.name}</span>
                    <MessageCircle className="size-4 shrink-0 text-signal" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </details>
          ) : null}
          <p className="mt-5 rounded-lg border border-ridge/70 px-3 py-2 text-xs leading-5 text-lichen">
            <b className="text-mist">Members see:</b> {STAGE_INFO[stage].member}
          </p>
        </div>
      </div>
    </section>
  );
}
