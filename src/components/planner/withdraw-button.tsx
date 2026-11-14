"use client";

import { useRouter } from "next/navigation";
import { withdrawProposal } from "@/actions/planner";
import { FormMessage, useActionRunner } from "@/components/forms/use-action-runner";
import { Button } from "@/components/ui/button";

export function WithdrawProposalButton({ id }: { id: string }) {
  const router = useRouter();
  const { pending, result, run } = useActionRunner();
  return (
    <div className="grid gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => void run(() => withdrawProposal(id), () => router.push("/planner"))}
      >
        {pending ? "Withdrawing…" : "Withdraw my proposal"}
      </Button>
      <FormMessage result={result} />
    </div>
  );
}
