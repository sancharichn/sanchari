"use client";

import { useState } from "react";
import { Crosshair, ExternalLink, MapPin } from "lucide-react";
import { Field, Input } from "@/components/ui/form";
import { cleanMapsUrl, mapQueryFromUrl, mapsEmbedSrc, mapsSearchUrl, mapsUrlForCoords } from "@/lib/maps";

/**
 * "Google Maps location": paste the link from Google Maps (Share → Copy link), find the place
 * there first, or use where you are right now. Shows a small map when the spot can be read.
 */
export function MapLinkField({ id, value, onChange, placeName, error }: { id: string; value: string; onChange: (value: string) => void; placeName?: string; error?: string }) {
  const [locating, setLocating] = useState(false);
  const [note, setNote] = useState("");
  const clean = value.trim() ? cleanMapsUrl(value) : null;
  const query = clean ? mapQueryFromUrl(clean) : null;

  function useMyLocation() {
    if (!navigator.geolocation) {
      setNote("This browser can't share your location. Paste a link instead.");
      return;
    }
    setLocating(true);
    setNote("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange(mapsUrlForCoords(pos.coords.latitude, pos.coords.longitude));
        setLocating(false);
      },
      () => {
        setNote("Couldn't get your location. Allow location access, or paste a link instead.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <div className="grid gap-2">
      <Field label="Google Maps location (optional)" htmlFor={id} error={error ?? (value.trim() && !clean ? "That doesn't look like a Google Maps link." : undefined)} hint="In Google Maps, open the place, tap Share, then Copy link, and paste it here.">
        <Input id={id} inputMode="url" value={value} maxLength={800} placeholder="https://maps.app.goo.gl/…" onChange={(e) => onChange(e.target.value)} />
      </Field>
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
        <a href={mapsSearchUrl(placeName?.trim() || "")} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-signal underline-offset-4 hover:underline">
          <ExternalLink className="size-4" aria-hidden="true" /> {placeName?.trim() ? `Find ${placeName.trim()} on Google Maps` : "Open Google Maps"}
        </a>
        <button type="button" onClick={useMyLocation} disabled={locating} className="inline-flex items-center gap-1.5 font-semibold text-signal underline-offset-4 hover:underline disabled:opacity-60">
          <Crosshair className="size-4" aria-hidden="true" /> {locating ? "Finding you…" : "Use where I am now"}
        </button>
        {value ? (
          <button type="button" onClick={() => onChange("")} className="text-lichen underline-offset-4 hover:underline">
            Clear
          </button>
        ) : null}
      </div>
      {note ? <p role="status" className="text-sm text-lichen">{note}</p> : null}
      {clean ? (
        query ? (
          <iframe title="Map preview" src={mapsEmbedSrc(query)} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-40 w-full rounded-lg border border-ridge bg-night" />
        ) : (
          <p className="inline-flex items-center gap-1.5 text-sm text-mist">
            <MapPin className="size-4 text-signal" aria-hidden="true" /> Google Maps link added. The map appears once you save.
          </p>
        )
      ) : null}
    </div>
  );
}
