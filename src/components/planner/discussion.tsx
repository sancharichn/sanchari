"use client";

import { useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { addProposalComment, deleteProposalComment } from "@/actions/planner";
import { FormMessage, useActionRunner } from "@/components/forms/use-action-runner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form";
import { firstName, formatDateTime } from "@/lib/format";
import type { ProposalComment } from "@/lib/planner-queries";

/** The group's discussion on a proposal. */
export function Discussion({
  proposalId,
  comments,
  viewer,
}: {
  proposalId: string;
  comments: ProposalComment[];
  viewer: { id: string; isAdmin: boolean } | null;
}) {
  const [body, setBody] = useState("");
  const { pending, result, run, fieldErrors } = useActionRunner();
  const remover = useActionRunner();

  return (
    <section aria-labelledby="talk-heading" className="mt-12">
      <h2 id="talk-heading" className="stretch-semiwide text-xl font-bold">
        Discussion{comments.length > 0 ? ` (${comments.length})` : ""}
      </h2>
      <p className="mt-1 text-sm text-lichen">Better dates, a camp or contact you know, what it might cost.</p>

      {comments.length === 0 ? (
        <p className="mt-5 text-mist/90">No one has written yet. Start the conversation.</p>
      ) : (
        <ol className="mt-5 grid gap-3">
          {comments.map((c) => (
            <li key={c.id} className="rounded-panel border border-ridge bg-basalt p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm">
                  <span className="font-semibold text-mist">{firstName(c.name)}</span>{" "}
                  <span className="text-lichen">{formatDateTime(c.createdAt)}</span>
                </p>
                {viewer && (viewer.id === c.userId || viewer.isAdmin) ? (
                  <button
                    type="button"
                    disabled={remover.pending}
                    onClick={() => void remover.run(() => deleteProposalComment(c.id))}
                    className="rounded-md p-1 text-lichen transition-colors hover:text-ember"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    <span className="sr-only">Delete this comment by {firstName(c.name)}</span>
                  </button>
                ) : null}
              </div>
              <p className="mt-2 whitespace-pre-line text-mist/90">{c.body}</p>
            </li>
          ))}
        </ol>
      )}
      {remover.result && !remover.result.ok ? <FormMessage result={remover.result} /> : null}

      {viewer ? (
        <form
          className="mt-6 grid max-w-2xl gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => addProposalComment(proposalId, { body }), () => setBody(""));
          }}
        >
          <label htmlFor="talk-body" className="text-sm font-semibold text-mist">
            Add to the discussion
          </label>
          <Textarea
            id="talk-body"
            rows={3}
            maxLength={1000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            aria-invalid={Boolean(fieldErrors.body)}
            aria-describedby={fieldErrors.body ? "talk-body-error" : undefined}
          />
          {fieldErrors.body ? (
            <p id="talk-body-error" className="text-sm text-ember">
              {fieldErrors.body}
            </p>
          ) : null}
          <div>
            <Button type="submit" disabled={pending || body.trim().length < 2}>
              {pending ? "Posting…" : "Post"}
            </Button>
          </div>
          {result && !result.ok && !fieldErrors.body ? <FormMessage result={result} /> : null}
        </form>
      ) : (
        <p className="mt-6 text-mist">
          <Link
            href={`/signin?callbackUrl=${encodeURIComponent(`/planner/${proposalId}`)}`}
            className="font-semibold underline underline-offset-4 hover:text-signal"
          >
            Sign in
          </Link>{" "}
          to join the discussion.
        </p>
      )}
    </section>
  );
}
