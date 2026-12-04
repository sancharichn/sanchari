"use client";

import { useMemo, useState } from "react";
import { Images, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { CalendarPhoto } from "@/lib/calendar-photos";

/** Choose the photo for one month from the calendar photo folder, or let chance pick. */
export function PhotoPicker({
  monthName,
  pool,
  current,
  disabled,
  onPick,
  onRandom,
}: {
  monthName: string;
  pool: CalendarPhoto[];
  current: number;
  disabled?: boolean;
  onPick: (index: number) => void;
  onRandom: () => void;
}) {
  const albums = useMemo(() => Array.from(new Set(pool.map((p) => p.album))), [pool]);
  const [album, setAlbum] = useState<string>("all");
  const shown = pool.map((photo, index) => ({ photo, index })).filter(({ photo }) => album === "all" || photo.album === album);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost" disabled={disabled} aria-label={`Choose the ${monthName} photo`}>
          <Images className="size-4" aria-hidden="true" />
          Photo
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Choose your {monthName} photo</DialogTitle>
          <DialogDescription>
            Every photo in Sanchari&apos;s calendar photo folder. Pick one of yours, or let chance choose.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {albums.length > 1 ? (
            <label className="flex items-center gap-2 text-sm text-lichen">
              Album
              <select
                value={album}
                onChange={(e) => setAlbum(e.target.value)}
                className="h-10 rounded-lg border border-ridge bg-night px-3 text-mist"
              >
                <option value="all">All albums ({pool.length})</option>
                {albums.map((name) => (
                  <option key={name} value={name}>
                    {name} ({pool.filter((p) => p.album === name).length})
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <DialogClose asChild>
            <Button size="sm" variant="outline" onClick={onRandom}>
              <Shuffle className="size-4" aria-hidden="true" />
              Surprise me
            </Button>
          </DialogClose>
        </div>
        <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
          {shown.map(({ photo, index }) => (
            <li key={photo.id}>
              <DialogClose asChild>
                <button
                  type="button"
                  onClick={() => onPick(index)}
                  aria-pressed={index === current}
                  aria-label={`Use photo ${index + 1}${photo.album ? ` from ${photo.album}` : ""}`}
                  className="block w-full overflow-hidden rounded-lg border border-ridge focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal aria-pressed:border-signal aria-pressed:ring-2 aria-pressed:ring-signal"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.thumb} alt="" loading="lazy" className="aspect-[3/4] w-full bg-basalt object-cover transition-opacity hover:opacity-80" />
                </button>
              </DialogClose>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
