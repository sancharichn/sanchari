"use client";

import { useState } from "react";
import { setSiteNews } from "@/actions/site-news";
import { FormMessage, useActionRunner } from "@/components/forms/use-action-runner";
import { Button } from "@/components/ui/button";

export function SiteNewsToggle({ receiving }: { receiving: boolean }) {
  const [on, setOn] = useState(receiving);
  const { pending, result, run } = useActionRunner();
  return (
    <form
      className="mt-4 grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        void run(() => setSiteNews(on));
      }}
    >
      <label className="flex items-start gap-3">
        <input className="mt-1" type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} />
        Email me about new trips, meetups and changes to the site. Emails about trips I&apos;ve registered for come anyway.
      </label>
      <Button className="w-fit" variant="outline" disabled={pending || on === receiving}>
        Save email preference
      </Button>
      <FormMessage result={result} />
    </form>
  );
}
