"use client";

import { useState } from "react";
import { Camera, Pencil, Plus, X } from "lucide-react";
import { addExpense, updateExpense, uploadExpenseReceipt } from "@/actions/admin";
import { FormMessage, useActionRunner } from "@/components/forms/use-action-runner";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, Input, NativeSelect } from "@/components/ui/form";
import { RECEIPT_MAX_SIDE, receiptPath } from "@/lib/receipts";
import { shrinkPhoto } from "@/lib/shrink-photo";
import { EXPENSE_CATEGORIES } from "@/lib/validation";

const todayIST = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export type EditableExpense = {
  id: string;
  title: string;
  category: string;
  amount: string;
  paidById: string;
  receiptUrl: string | null;
  receiptId: string | null;
  spentDate: string;
};

export function AddExpenseDialog({
  tripId,
  payers,
  defaultPayerId,
  expense,
}: {
  tripId: string;
  payers: Array<{ id: string; label: string }>;
  defaultPayerId: string;
  /** Pass an expense to edit it instead of adding a new one. */
  expense?: EditableExpense;
}) {
  const blank = expense
    ? {
        title: expense.title,
        category: (EXPENSE_CATEGORIES as readonly string[]).includes(expense.category) ? expense.category : "Other",
        amount: expense.amount,
        paidById: expense.paidById,
        receiptUrl: expense.receiptUrl ?? "",
        spentDate: expense.spentDate,
        receiptId: expense.receiptId ?? "",
      }
    : { title: "", category: "Transport", amount: "", paidById: defaultPayerId, receiptUrl: "", spentDate: todayIST(), receiptId: "" };
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(blank);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const { pending, result, setResult, run, fieldErrors } = useActionRunner();

  async function attach(file: File) {
    setUploading(true);
    setUploadError(null);
    try {
      const { blob, width, height } = await shrinkPhoto(file, RECEIPT_MAX_SIDE);
      const form = new FormData();
      form.set("file", new File([blob], "receipt", { type: blob.type }));
      form.set("width", String(width));
      form.set("height", String(height));
      const res = await uploadExpenseReceipt(tripId, form);
      if (res.ok && typeof res.data?.receiptId === "string") setValues((v) => ({ ...v, receiptId: res.data!.receiptId as string }));
      else setUploadError(res.message);
    } catch {
      setUploadError("That photo couldn't be read. Try a JPEG or PNG.");
    } finally {
      setUploading(false);
    }
  }

  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));
  const aria = (id: string, key: string, hint = false) => ({
    "aria-invalid": Boolean(fieldErrors[key]),
    "aria-describedby": fieldErrors[key] ? `${id}-error` : hint ? `${id}-hint` : undefined,
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setResult(null);
          setValues(blank);
        }
      }}
    >
      <DialogTrigger asChild>
        {expense ? (
          <Button size="sm" variant="ghost" aria-label={`Edit ${expense.title}`}>
            <Pencil className="size-4" aria-hidden="true" />
            Edit
          </Button>
        ) : (
          <Button size="sm">
            <Plus className="size-4" aria-hidden="true" />
            Add expense
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{expense ? "Edit expense" : "Add an expense"}</DialogTitle>
          <DialogDescription>A shared cost for this trip, who paid for it and when.</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (expense) {
              void run(() => updateExpense(expense.id, values));
              return;
            }
            void run(
              () => addExpense(tripId, values),
              () => setValues({ ...blank, paidById: values.paidById, category: values.category, spentDate: values.spentDate }),
            );
          }}
        >
          <Field label="What for" htmlFor="exp-title" hint="For example: Bus hire, Chennai to Kolli Hills" error={fieldErrors.title}>
            <Input id="exp-title" value={values.title} onChange={set("title")} {...aria("exp-title", "title", true)} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Category" htmlFor="exp-category" error={fieldErrors.category}>
              <NativeSelect id="exp-category" value={values.category} onChange={set("category")}>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Amount (₹)" htmlFor="exp-amount" error={fieldErrors.amount}>
              <Input id="exp-amount" inputMode="decimal" value={values.amount} onChange={set("amount")} {...aria("exp-amount", "amount")} />
            </Field>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Paid by" htmlFor="exp-payer" hint="Whose money it came from" error={fieldErrors.paidById}>
              <NativeSelect id="exp-payer" value={values.paidById} onChange={set("paidById")} {...aria("exp-payer", "paidById", true)}>
                {payers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Paid on" htmlFor="exp-date" error={fieldErrors.spentDate}>
              <Input id="exp-date" type="date" value={values.spentDate} onChange={set("spentDate")} {...aria("exp-date", "spentDate")} />
            </Field>
          </div>
          <div className="grid gap-2">
            <p className="text-sm font-semibold text-mist">Receipt</p>
            {values.receiptId ? (
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={receiptPath(values.receiptId)} alt="Receipt photo" className="h-16 w-16 rounded-md border border-ridge object-cover" />
                <Button type="button" size="sm" variant="ghost" onClick={() => setValues((v) => ({ ...v, receiptId: "" }))}>
                  <X className="size-4" />
                  Remove photo
                </Button>
              </div>
            ) : (
              <label className={buttonVariants({ size: "sm", variant: "outline", className: "w-fit cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-signal" })}>
                <Camera className="size-4" aria-hidden="true" />
                {uploading ? "Uploading…" : "Add receipt photo"}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void attach(file);
                  }}
                />
              </label>
            )}
            {uploadError ? <p className="text-sm text-ember">{uploadError}</p> : null}
            <details className="text-sm">
              <summary className="cursor-pointer text-lichen">Or paste a link instead</summary>
              <div className="mt-2">
                <Field label="Receipt link" htmlFor="exp-receipt" hint="A Drive or photo link." error={fieldErrors.receiptUrl}>
                  <Input
                    id="exp-receipt"
                    type="url"
                    inputMode="url"
                    placeholder="https://"
                    value={values.receiptUrl}
                    onChange={set("receiptUrl")}
                    {...aria("exp-receipt", "receiptUrl", true)}
                  />
                </Field>
              </div>
            </details>
          </div>
          <FormMessage result={result} />
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                Close
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending || uploading}>
              {pending ? "Saving…" : expense ? "Save changes" : "Add expense"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
