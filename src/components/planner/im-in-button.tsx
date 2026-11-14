"use client";

import { Check, Hand } from "lucide-react";
import { toggleProposalVote } from "@/actions/planner";
import { FormMessage, useActionRunner } from "@/components/forms/use-action-runner";
import { Button } from "@/components/ui/button";

/** Tap to say you'd join this trip; tap again to take it back. */
export function ImInButton({ id, joined, disabled }: { id: string; joined: boolean; disabled?: boolean }) {
  const { pending, result, run } = useActionRunner();
  return (
    <div className="grid gap-2">
      <Button
        type="button"
        size="lg"
        variant={joined ? "outline" : "default"}
        aria-pressed={joined}
        disabled={pending || (disabled && !joined)}
        onClick={() => void run(() => toggleProposalVote(id))}
      >
        {joined ? <Check className="size-5" aria-hidden="true" /> : <Hand className="size-5" aria-hidden="true" />}
        {joined ? "You’re in" : "I’m in"}
      </Button>
      {joined ? <p className="text-xs text-lichen">Tap again if you can&apos;t make it after all.</p> : null}
      {result && !result.ok ? <FormMessage result={result} /> : null}
    </div>
  );
}
