"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { makeTripFromProposal, updateProposalStatus } from "@/actions/planner";
import { FormMessage, useActionRunner } from "@/components/forms/use-action-runner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, NativeSelect, Textarea } from "@/components/ui/form";
import { PROPOSAL_STATUSES, PROPOSAL_STATUS_LABEL, type ProposalStatusValue } from "@/lib/planner";

/** Shown to organisers on a proposal page: status, a note for the group, and turning it into a trip. */
export function OrganiserControls({
  id,
  status,
  organiserNote,
  tripId,
}: {
  id: string;
  status: ProposalStatusValue;
  organiserNote: string | null;
  tripId: string | null;
}) {
  const router = useRouter();
  const [values, setValues] = useState({ status, organiserNote: organiserNote ?? "" });
  const saver = useActionRunner();
  const maker = useActionRunner();

  return (
    <div className="rounded-panel border border-signal/40 bg-basalt p-5">
      <h2 className="font-bold text-mist">Organisers</h2>
      <form
        className="mt-4 grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void saver.run(() => updateProposalStatus(id, values));
        }}
      >
        <Field label="Status" htmlFor="po-status">
          <NativeSelect
            id="po-status"
            value={values.status}
            onChange={(e) => setValues((v) => ({ ...v, status: e.target.value as ProposalStatusValue }))}
          >
            {PROPOSAL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {PROPOSAL_STATUS_LABEL[s]}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Note for the group (optional)" htmlFor="po-note" error={saver.fieldErrors.organiserNote}>
          <Textarea
            id="po-note"
            rows={3}
            maxLength={1000}
            value={values.organiserNote}
            placeholder="e.g. Shortlisted: we're checking the camp for the second weekend."
            onChange={(e) => setValues((v) => ({ ...v, organiserNote: e.target.value }))}
          />
        </Field>
        <div>
          <Button type="submit" variant="outline" disabled={saver.pending}>
            {saver.pending ? "Saving…" : "Save"}
          </Button>
        </div>
        <FormMessage result={saver.result} />
      </form>

      <div className="mt-5 border-t border-ridge pt-5">
        {tripId ? (
          <Link href={`/admin/trips/${tripId}`} className={buttonVariants({ size: "sm" })}>
            Open the draft trip
          </Link>
        ) : (
          <>
            <p className="text-sm text-lichen">
              Creates a draft trip with this place, type and dates, and marks the proposal Planned.
            </p>
            <Button
              type="button"
              size="sm"
              className="mt-3"
              disabled={maker.pending}
              onClick={() =>
                void maker.run(
                  () => makeTripFromProposal(id),
                  (res) => {
                    const trip = res.ok ? res.data?.tripId : undefined;
                    if (typeof trip === "string") router.push(`/admin/trips/${trip}`);
                  },
                )
              }
            >
              {maker.pending ? "Creating…" : "Make a draft trip"}
            </Button>
            <FormMessage result={maker.result} />
          </>
        )}
      </div>
    </div>
  );
}
