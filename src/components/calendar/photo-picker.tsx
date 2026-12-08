"use client";

import { useMemo, useRef, useState } from "react";
import { HardDrive, Images, Shuffle, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { CalendarPhoto } from "@/lib/calendar-photos";
import { shareCalendarPhoto } from "@/actions/calendar-uploads";
import { CALENDAR_UPLOAD_MAX_SIDE, CALENDAR_UPLOAD_THUMB_SIDE } from "@/lib/calendar-upload";
import { shrinkPhoto } from "@/lib/shrink-photo";
import { pickFromDrive, type DrivePickerConfig } from "./drive-picker";

/** Choose the photo for one month from the calendar photo folder, or let chance pick. */
export function PhotoPicker({
  monthName,
  pool,
  current,
  disabled,
  onPick,
  onRandom,
  onOwn,
  signedIn = false,
  drive = null,
}: {
  monthName: string;
  pool: CalendarPhoto[];
  current: number;
  disabled?: boolean;
  onPick: (index: number) => void;
  onRandom: () => void;
  /** A photo of their own, as an address this page can draw (a blob: URL). */
  onOwn: (src: string) => void;
  /** Members can also share the photo into the "Members' uploads" album. */
  signedIn?: boolean;
  /** Set when "From your Google Drive" is configured. */
  drive?: DrivePickerConfig | null;
}) {
  const [shareIt, setShareIt] = useState(false);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  async function fromDrive() {
    if (!drive) return;
    // Google's picker opens over the page; our dialog would sit on top and trap the focus, so close it.
    setOpen(false);
    try {
      const blob = await pickFromDrive(drive);
      if (!blob) return;
      setOpen(true);
      await fromDevice(new File([blob], "drive-photo", { type: blob.type || "image/jpeg" }));
    } catch {
      setOpen(true);
      setNote("Google Drive didn't open. Check pop-ups are allowed, or save the photo to your phone and use the first button.");
    }
  }

  async function fromDevice(file: File | undefined) {
    if (!file) return;
    setNote("Getting your photo ready…");
    try {
      // Big enough for a sharp 1080 × 2340 wallpaper and a print, small enough to stay quick.
      const full = await shrinkPhoto(file, CALENDAR_UPLOAD_MAX_SIDE);
      onOwn(URL.createObjectURL(full.blob));
      if (shareIt && signedIn) {
        setNote("Sharing it with members…");
        const thumb = await shrinkPhoto(file, CALENDAR_UPLOAD_THUMB_SIDE);
        const form = new FormData();
        form.set("file", new File([full.blob], "photo", { type: full.blob.type }));
        form.set("thumb", new File([thumb.blob], "thumb", { type: thumb.blob.type }));
        form.set("width", String(full.width));
        form.set("height", String(full.height));
        const result = await shareCalendarPhoto(form).catch(() => ({ ok: false as const, message: "Sharing didn't work just now." }));
        if (!result.ok) {
          setNote(`${result.message} It's on your calendar anyway.`);
          return;
        }
      }
      setNote("");
      setOpen(false);
    } catch {
      setNote("That photo couldn't be opened. Try a JPEG or PNG.");
    }
  }

  const albums = useMemo(() => Array.from(new Set(pool.map((p) => p.album))), [pool]);
  const [album, setAlbum] = useState<string>("all");
  const shown = pool
    .map((photo, index) => ({ photo, index }))
    .filter(({ photo }) => album === "all" || photo.album === album);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setNote("");
      }}
    >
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
            Use one of your own photos, or pick from Sanchari&apos;s calendar photo folder, or let chance choose.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <Button size="sm" onClick={() => fileInput.current?.click()}>
            <Upload className="size-4" aria-hidden="true" />
            From your phone or computer
          </Button>
          {drive ? (
            <Button size="sm" variant="outline" onClick={() => void fromDrive()}>
              <HardDrive className="size-4" aria-hidden="true" />
              From your Google Drive
            </Button>
          ) : null}
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              void fromDevice(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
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
        <p className="mt-2 text-xs text-lichen">
          Your own photos stay on your device: they&apos;re used to make your calendar here and aren&apos;t uploaded
          {signedIn ? ", unless you tick the box below." : "."}
        </p>
        {signedIn ? (
          <label className="mt-2 flex w-fit cursor-pointer items-start gap-2 text-sm text-mist">
            <input
              type="checkbox"
              checked={shareIt}
              onChange={(e) => setShareIt(e.target.checked)}
              className="mt-0.5 size-4 accent-[#d8c968]"
            />
            <span>
              Also share it in <b>Members&apos; uploads</b>, so everyone making a Sanchari calendar can use it. Only
              share photos you took, and ask the people in them first.
            </span>
          </label>
        ) : null}
        {note ? (
          <p role="status" className="mt-1 text-sm text-mist">
            {note}
          </p>
        ) : null}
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
                  <img
                    src={photo.thumb}
                    alt=""
                    loading="lazy"
                    className="aspect-[3/4] w-full bg-basalt object-cover transition-opacity hover:opacity-80"
                  />
                </button>
              </DialogClose>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
