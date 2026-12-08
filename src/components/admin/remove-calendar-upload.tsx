"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { removeCalendarUpload } from "@/actions/calendar-uploads";

/** Takes a shared calendar photo down, after a second tap to confirm. */
export function RemoveCalendarUpload({ id }: { id: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  if (!confirming)
    return (
      <Button size="sm" variant="outline" onClick={() => setConfirming(true)}>
        Take down
      </Button>
    );
  return (
    <div className="grid gap-1">
      <Button
        size="sm"
        variant="destructive"
        disabled={pending}
        onClick={() => start(async () => setFailed(!(await removeCalendarUpload(id)).ok))}
      >
        {pending ? "Removing…" : "Remove for good"}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
        Keep it
      </Button>
      {failed ? <p role="alert">Couldn&apos;t remove it. Try again.</p> : null}
    </div>
  );
}
