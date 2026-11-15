"use client";

import { useState } from "react";
import { saveSiteSurvey } from "@/actions/site-survey";
import { FormMessage, useActionRunner } from "@/components/forms/use-action-runner";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { CHANNEL_OPTIONS, EASE_LABEL, WANT_OPTIONS } from "@/lib/site-survey";

type Answers = {
  wants: string[];
  wantsOther: string;
  channels: string[];
  tripMustShow: string;
  problems: string;
  ease: string;
};

const chip =
  "flex cursor-pointer items-center gap-3 rounded-[10px] border border-ridge p-3 text-sm text-mist transition-colors has-[:checked]:border-signal has-[:checked]:bg-signal/10 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-signal";

export function SiteSurveyForm({ initial }: { initial: Answers }) {
  const [a, setA] = useState(initial);
  const { pending, result, run, fieldErrors } = useActionRunner();
  const toggle = (key: "wants" | "channels", id: string) =>
    setA((v) => ({ ...v, [key]: v[key].includes(id) ? v[key].filter((x) => x !== id) : [...v[key], id] }));

  return (
    <form
      className="grid max-w-3xl gap-10"
      onSubmit={(e) => {
        e.preventDefault();
        void run(() => saveSiteSurvey(a));
      }}
    >
      <fieldset aria-describedby={fieldErrors.wants ? "wants-error" : undefined}>
        <legend className="text-lg font-semibold text-mist">1. What would you like to do with Sanchari on this site?</legend>
        <p className="mt-1 text-sm text-lichen">Tick everything that matters to you.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {WANT_OPTIONS.map((o) => (
            <label key={o.id} className={chip}>
              <input type="checkbox" className="size-4 accent-[#FFE600]" checked={a.wants.includes(o.id)} onChange={() => toggle("wants", o.id)} />
              {o.label}
            </label>
          ))}
        </div>
        <div className="mt-4">
          <Field label="Anything else?" htmlFor="sv-other" error={fieldErrors.wantsOther}>
            <Input id="sv-other" maxLength={500} value={a.wantsOther} onChange={(e) => setA((v) => ({ ...v, wantsOther: e.target.value }))} />
          </Field>
        </div>
        {fieldErrors.wants ? (
          <p id="wants-error" className="mt-2 text-sm text-ember">
            {fieldErrors.wants}
          </p>
        ) : null}
      </fieldset>

      <fieldset>
        <legend className="text-lg font-semibold text-mist">2. When a new trip is published, where should you hear about it?</legend>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {CHANNEL_OPTIONS.map((o) => (
            <label key={o.id} className={chip}>
              <input type="checkbox" className="size-4 accent-[#FFE600]" checked={a.channels.includes(o.id)} onChange={() => toggle("channels", o.id)} />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>

      <Field
        label="3. What must a published trip show before you'd register?"
        htmlFor="sv-show"
        hint="For example: cost, meeting point, who's going, photos of the place, how hard the trek is."
        error={fieldErrors.tripMustShow}
      >
        <Textarea id="sv-show" rows={3} maxLength={1000} value={a.tripMustShow} onChange={(e) => setA((v) => ({ ...v, tripMustShow: e.target.value }))} />
      </Field>

      <Field
        label="4. What did you try, and what didn't work or confused you?"
        htmlFor="sv-problems"
        hint="Signing in, the planner, registering, your profile: anything at all."
        error={fieldErrors.problems}
      >
        <Textarea id="sv-problems" rows={4} maxLength={2000} value={a.problems} onChange={(e) => setA((v) => ({ ...v, problems: e.target.value }))} />
      </Field>

      <fieldset>
        <legend className="text-lg font-semibold text-mist">5. Overall, how easy was the site to use?</legend>
        <div className="mt-4 flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className={chip}>
              <input type="radio" name="ease" className="size-4 accent-[#FFE600]" checked={a.ease === String(n)} onChange={() => setA((v) => ({ ...v, ease: String(n) }))} />
              {EASE_LABEL[n]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-3">
        <Button type="submit" size="lg" className="w-fit" disabled={pending}>
          {pending ? "Sending…" : "Send my answers"}
        </Button>
        <FormMessage result={result} />
      </div>
    </form>
  );
}
