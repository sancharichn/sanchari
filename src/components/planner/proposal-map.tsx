"use client";

import { useState } from "react";
import { MapPin, Navigation, Pencil } from "lucide-react";
import { setProposalLocation } from "@/actions/planner";
import { FormMessage, useActionRunner } from "@/components/forms/use-action-runner";
import { Button } from "@/components/ui/button";
import { mapsEmbedSrc } from "@/lib/maps";
import { MapLinkField } from "./map-link-field";

/** The proposal's spot on a map, with links to open it or get directions; the proposer can change it. */
export function ProposalMap({ id, mapUrl, mapQuery, placeLabel, canEdit }: { id: string; mapUrl: string | null; mapQuery: string | null; placeLabel: string; canEdit: boolean }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(mapUrl ?? "");
  const { pending, result, run, fieldErrors } = useActionRunner();
  if (!mapUrl && !canEdit) return null;
  const query = mapQuery ?? placeLabel;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;

  return (
    <section aria-labelledby="map-heading" className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="map-heading" className="stretch-semiwide flex items-center gap-2 text-xl font-bold">
          <MapPin className="size-5 text-signal" aria-hidden="true" /> Location
        </h2>
        {canEdit && !editing ? (
          <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-signal underline-offset-4 hover:underline">
            <Pencil className="size-4" aria-hidden="true" /> {mapUrl ? "Change" : "Add a Google Maps location"}
          </button>
        ) : null}
      </div>

      {editing ? (
        <form
          className="mt-4 grid gap-3 rounded-panel border border-ridge bg-basalt p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => setProposalLocation(id, value), () => setEditing(false));
          }}
        >
          <MapLinkField id="proposal-map" value={value} onChange={setValue} placeName={placeLabel} error={fieldErrors.mapUrl} />
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={pending}>{pending ? "Saving…" : "Save location"}</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => { setEditing(false); setValue(mapUrl ?? ""); }}>Cancel</Button>
          </div>
          <FormMessage result={result} />
        </form>
      ) : mapUrl ? (
        <>
          <iframe title={`Map of ${placeLabel}`} src={mapsEmbedSrc(query)} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="mt-4 h-72 w-full rounded-panel border border-ridge bg-night" />
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-ridge px-4 text-sm font-semibold text-mist hover:border-signal">
              <MapPin className="size-4 text-signal" aria-hidden="true" /> Open in Google Maps
            </a>
            <a href={directions} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-ridge px-4 text-sm font-semibold text-mist hover:border-signal">
              <Navigation className="size-4 text-signal" aria-hidden="true" /> Directions
            </a>
          </div>
          {result?.ok ? <div className="mt-2"><FormMessage result={result} /></div> : null}
        </>
      ) : (
        <p className="mt-3 text-sm text-lichen">No map yet. Add the exact spot (a homestay, a trailhead, a waterfall) so everyone can see where it is.</p>
      )}
    </section>
  );
}
