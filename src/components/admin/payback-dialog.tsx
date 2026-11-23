"use client";

import { useState } from "react";
import { HandCoins } from "lucide-react";
import { recordHandover } from "@/actions/trip-accounts";
import { FormMessage, useActionRunner } from "@/components/forms/use-action-runner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, NativeSelect } from "@/components/ui/form";

const todayIST = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

/** Record money one organiser passed to another, optionally filled in from a suggested payback. */
export function PaybackDialog({
  tripId,
  people,
  suggestion,
  label = "Record a payback",
  variant = "outline",
}: {
  tripId: string;
  people: Array<{ id: string; label: string }>;
  suggestion?: { fromId: string; toId: string; amount: string };
  label?: string;
  variant?: "outline" | "default";
}) {
  const blank = {
    fromId: suggestion?.fromId ?? people[0]?.id ?? "",
    toId: suggestion?.toId ?? people[1]?.id ?? "",
    amount: suggestion?.amount ?? "",
    method: "UPI",
    reference: "",
    note: "",
    paidDate: todayIST(),
  };
  const [open, setOpen] = useState(false);
  const [v, setV] = useState(blank);
  const { pending, result, setResult, run, fieldErrors } = useActionRunner();
  const set = (key: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV((x) => ({ ...x, [key]: e.target.value }));

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setResult(null);
          setV(blank);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant={variant}>
          <HandCoins className="size-4" aria-hidden="true" />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record a payback</DialogTitle>
          <DialogDescription>Money one organiser sent another for this trip, for example to cover what they spent from their own pocket.</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            void run(
              () => recordHandover(tripId, v),
              () => setOpen(false),
            );
          }}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="From" htmlFor="pb-from" error={fieldErrors.fromId}>
              <NativeSelect id="pb-from" value={v.fromId} onChange={set("fromId")}>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="To" htmlFor="pb-to" error={fieldErrors.toId}>
              <NativeSelect id="pb-to" value={v.toId} onChange={set("toId")}>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Amount (₹)" htmlFor="pb-amount" error={fieldErrors.amount}>
              <Input id="pb-amount" inputMode="decimal" value={v.amount} onChange={set("amount")} />
            </Field>
            <Field label="Paid on" htmlFor="pb-date" error={fieldErrors.paidDate}>
              <Input id="pb-date" type="date" value={v.paidDate} onChange={set("paidDate")} />
            </Field>
            <Field label="Method" htmlFor="pb-method">
              <NativeSelect id="pb-method" value={v.method} onChange={set("method")}>
                <option value="UPI">UPI</option>
                <option value="BANK">Bank transfer</option>
                <option value="CASH">Cash</option>
                <option value="OTHER">Other</option>
              </NativeSelect>
            </Field>
            <Field label="Reference" htmlFor="pb-ref" hint="Optional: UPI or bank reference" error={fieldErrors.reference}>
              <Input id="pb-ref" maxLength={120} value={v.reference} onChange={set("reference")} />
            </Field>
          </div>
          <Field label="Note" htmlFor="pb-note" error={fieldErrors.note}>
            <Input id="pb-note" maxLength={500} value={v.note} onChange={set("note")} />
          </Field>
          <FormMessage result={result} />
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                Close
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Record payback"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
