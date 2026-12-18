"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { addPlannerPlace, createProposal } from "@/actions/planner";
import { FormMessage, useActionRunner } from "@/components/forms/use-action-runner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/form";
import { MONTHS, type ClashCandidate } from "@/lib/planner";
import { ClashNotice } from "./clash-notice";
import { MapLinkField } from "./map-link-field";
import type { PlaceOption } from "@/lib/planner-queries";
import { KIND_OPTION_LABEL, TRIP_KINDS } from "@/lib/trips";

const NEW_PLACE = "__new__";

/** "Propose a trip": pick a place (or add one for everyone), a type and a month, dates if known. */
export function ProposeDialog({
  year,
  places,
  defaultMonth,
  trigger,
  clashCandidates = [],
}: {
  year: number;
  places: PlaceOption[];
  defaultMonth?: number;
  clashCandidates?: ClashCandidate[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [placeList, setPlaceList] = useState(places);
  const [placeId, setPlaceId] = useState("");
  const [newPlace, setNewPlace] = useState({ name: "", region: "" });
  const [values, setValues] = useState({
    kind: "DAY_TRIP",
    month: defaultMonth ? String(defaultMonth) : "",
    startDate: "",
    endDate: "",
    note: "",
    mapUrl: "",
  });
  const placeRunner = useActionRunner();
  const { pending, result, run, fieldErrors, setResult } = useActionRunner();

  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  const monthBounds = values.month
    ? {
        min: `${year}-${values.month.padStart(2, "0")}-01`,
        max: `${year}-${values.month.padStart(2, "0")}-${String(new Date(Date.UTC(year, Number(values.month), 0)).getUTCDate()).padStart(2, "0")}`,
      }
    : null;

  function addPlace() {
    void placeRunner.run(
      () => addPlannerPlace(newPlace),
      (res) => {
        const added = res.ok ? (res.data as PlaceOption | undefined) : undefined;
        if (!added) return;
        setPlaceList((list) =>
          list.some((p) => p.id === added.id)
            ? list
            : [...list, { id: added.id, name: added.name, region: newPlace.region || null }].sort((a, b) => a.name.localeCompare(b.name)),
        );
        setPlaceId(added.id);
        setNewPlace({ name: "", region: "" });
      },
    );
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    void run(
      () => createProposal({ ...values, year, placeId }),
      (res) => {
        setOpen(false);
        setResult(null);
        const id = res.ok ? res.data?.id : undefined;
        if (typeof id === "string") router.push(`/planner/${id}`);
      },
    );
  }

  const err = (key: string) => fieldErrors[key];
  const aria = (id: string, key: string) => ({
    "aria-invalid": Boolean(err(key)),
    "aria-describedby": err(key) ? `${id}-error` : undefined,
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Propose a trip for {year}</DialogTitle>
          <DialogDescription>
            Where should we go, and when? Rough ideas are welcome: the group will shape it together.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="grid gap-5">
          <Field label="Place" htmlFor="pp-place" error={err("placeId")} hint="Can't find it? Add it, and everyone can pick it too.">
            <NativeSelect
              id="pp-place"
              value={placeId}
              onChange={(e) => setPlaceId(e.target.value)}
              {...aria("pp-place", "placeId")}
            >
              <option value="">Pick a place</option>
              {placeList.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.region ? `${p.name}, ${p.region}` : p.name}
                </option>
              ))}
              <option value={NEW_PLACE}>Add a new place…</option>
            </NativeSelect>
          </Field>

          {placeId === NEW_PLACE ? (
            <div className="grid gap-3 rounded-[10px] border border-ridge p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Place name" htmlFor="pp-new-name" error={placeRunner.fieldErrors.name}>
                  <Input
                    id="pp-new-name"
                    value={newPlace.name}
                    maxLength={80}
                    placeholder="e.g. Kodaikanal"
                    onChange={(e) => setNewPlace((p) => ({ ...p, name: e.target.value }))}
                  />
                </Field>
                <Field label="Area (optional)" htmlFor="pp-new-region" error={placeRunner.fieldErrors.region}>
                  <Input
                    id="pp-new-region"
                    value={newPlace.region}
                    maxLength={80}
                    placeholder="e.g. Dindigul, Tamil Nadu"
                    onChange={(e) => setNewPlace((p) => ({ ...p, region: e.target.value }))}
                  />
                </Field>
              </div>
              <div>
                <Button type="button" size="sm" variant="outline" disabled={placeRunner.pending} onClick={addPlace}>
                  <Plus className="size-4" aria-hidden="true" />
                  {placeRunner.pending ? "Adding…" : "Add place"}
                </Button>
              </div>
              {placeRunner.result && !placeRunner.result.ok ? <FormMessage result={placeRunner.result} /> : null}
            </div>
          ) : placeRunner.result?.ok ? (
            <FormMessage result={placeRunner.result} />
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type" htmlFor="pp-kind" error={err("kind")}>
              <NativeSelect id="pp-kind" value={values.kind} onChange={set("kind")} {...aria("pp-kind", "kind")}>
                {TRIP_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {KIND_OPTION_LABEL[k]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Month" htmlFor="pp-month" error={err("month")}>
              <NativeSelect id="pp-month" value={values.month} onChange={set("month")} {...aria("pp-month", "month")}>
                <option value="">Pick a month</option>
                {MONTHS.map((m, i) => (
                  <option key={m} value={i + 1}>
                    {m} {year}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First day (optional)" htmlFor="pp-start" error={err("startDate")}>
              <Input
                id="pp-start"
                type="date"
                value={values.startDate}
                min={monthBounds?.min}
                max={monthBounds?.max}
                disabled={!values.month}
                onChange={set("startDate")}
                {...aria("pp-start", "startDate")}
              />
            </Field>
            <Field label="Last day (optional)" htmlFor="pp-end" error={err("endDate")}>
              <Input
                id="pp-end"
                type="date"
                value={values.endDate}
                min={values.startDate || monthBounds?.min}
                disabled={!values.startDate}
                onChange={set("endDate")}
                {...aria("pp-end", "endDate")}
              />
            </Field>
          </div>

          {values.month ? (
            <ClashNotice
              span={{ year, month: Number(values.month), start: values.startDate || null, end: values.endDate || values.startDate || null }}
              candidates={clashCandidates}
            />
          ) : null}

          <MapLinkField
            id="pp-map"
            value={values.mapUrl}
            onChange={(mapUrl) => setValues((v) => ({ ...v, mapUrl }))}
            placeName={placeList.find((p) => p.id === placeId)?.name ?? (placeId === NEW_PLACE ? newPlace.name : "")}
            error={err("mapUrl")}
          />

          <Field label="Why this trip? (optional)" htmlFor="pp-note" error={err("note")}>
            <Textarea
              id="pp-note"
              rows={3}
              maxLength={1000}
              value={values.note}
              placeholder="What makes it worth it, the best season, a camp or contact you know, rough cost…"
              onChange={set("note")}
            />
          </Field>

          <FormMessage result={result} />
          <DialogFooter>
            <Button type="submit" disabled={pending || !placeId || placeId === NEW_PLACE}>
              {pending ? "Proposing…" : "Propose this trip"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
