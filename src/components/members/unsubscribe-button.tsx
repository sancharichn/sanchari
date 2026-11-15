"use client";

import { unsubscribeFromSiteNews } from "@/actions/site-news";
import { FormMessage, useActionRunner } from "@/components/forms/use-action-runner";
import { Button } from "@/components/ui/button";

/** A button, not an automatic unsubscribe on opening the page: mail scanners open links too. */
export function UnsubscribeButton({ userId, token }: { userId: string; token: string }) {
  const { pending, result, run } = useActionRunner();
  if (result?.ok) return <FormMessage result={result} />;
  return (
    <div className="grid gap-3">
      <Button className="w-fit" size="lg" disabled={pending} onClick={() => void run(() => unsubscribeFromSiteNews(userId, token))}>
        {pending ? "Stopping…" : "Stop news emails"}
      </Button>
      <FormMessage result={result} />
    </div>
  );
}
