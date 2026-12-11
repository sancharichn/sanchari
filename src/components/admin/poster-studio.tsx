"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Copy, Download, ImagePlus } from "lucide-react";
import { publishHolidayPoster } from "@/actions/holiday-posters";
import { FormMessage, useActionRunner } from "@/components/forms/use-action-runner";
import { Button } from "@/components/ui/button";
import type { CalendarPhoto } from "@/lib/calendar-photos";
import { POSTER_FORMATS, posterCaption, type Occasion, type PosterFormat } from "@/lib/holiday-posters";
import { HolidayPoster } from "./holiday-poster";

type Upcoming = Occasion & { daysUntil: number };

/**
 * Organisers' poster studio: pick a day, a member's photo and a size, check the words, then
 * download the poster (or publish a feed post straight to Instagram once it's connected).
 */
export function PosterStudio({ occasions, photos, year, instagramReady }: { occasions: Upcoming[]; photos: CalendarPhoto[]; year: number; instagramReady: boolean }) {
  const [occasionId, setOccasionId] = useState(occasions[0]?.id ?? "");
  const occasion = occasions.find((o) => o.id === occasionId) ?? occasions[0];
  const [format, setFormat] = useState<PosterFormat>("feed");
  const [photo, setPhoto] = useState<string | null>(photos[0]?.full ?? null);
  const [headline, setHeadline] = useState(occasion.headline);
  const [line, setLine] = useState(occasion.line);
  const [showNative, setShowNative] = useState(true);
  const [morePhotos, setMorePhotos] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const poster = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);
  const { pending, result, run } = useActionRunner();
  const caption = useMemo(() => posterCaption(occasion, headline, line), [occasion, headline, line]);
  const { w, h } = POSTER_FORMATS[format];

  useEffect(() => {
    setHeadline(occasion.headline);
    setLine(occasion.line);
  }, [occasion]);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const fit = () => setScale(Math.min(el.clientWidth / w, (format === "story" ? 720 : 620) / h));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [w, h, format]);

  async function jpeg() {
    const node = poster.current;
    if (!node) throw new Error("not ready");
    const { toJpeg } = await import("html-to-image");
    const opts = { width: w, height: h, pixelRatio: 1, quality: 0.9, style: { transform: "none" } };
    await toJpeg(node, opts).catch(() => null); // first pass loads images and fonts
    return toJpeg(node, opts);
  }

  async function download() {
    setBusy(true);
    try {
      const url = await jpeg();
      const a = document.createElement("a");
      a.href = url;
      a.download = `sanchari-${occasion.id}-${format}.jpg`;
      a.click();
    } finally {
      setBusy(false);
    }
  }

  function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) setPhoto(URL.createObjectURL(file));
  }

  const shownPhotos = morePhotos ? photos : photos.slice(0, 18);

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,34rem)]">
      <div className="min-w-0 space-y-8">
        <section aria-labelledby="occasion-heading">
          <h2 id="occasion-heading" className="text-lg font-bold text-mist">1. The day</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {occasions.map((o) => (
              <li key={o.id}>
                <button
                  type="button"
                  aria-pressed={o.id === occasion.id}
                  onClick={() => setOccasionId(o.id)}
                  className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${o.id === occasion.id ? "border-signal bg-signal/10" : "border-ridge bg-night/40 hover:border-signal/50"}`}
                >
                  <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ background: o.accent }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-mist">{o.name}</span>
                    <span className="block text-xs text-lichen">
                      {o.day} {["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][o.month - 1]} · {o.daysUntil < 0 ? "passed" : o.daysUntil === 0 ? "today" : o.daysUntil === 1 ? "tomorrow" : `in ${o.daysUntil} days`}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="photo-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="photo-heading" className="text-lg font-bold text-mist">2. The photo</h2>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-signal">
              <ImagePlus className="size-4" aria-hidden="true" /> Use a photo from this device
              <input type="file" accept="image/*" className="sr-only" onChange={pickFile} />
            </label>
          </div>
          <p className="mt-1 text-xs text-lichen">From the calendar&apos;s trip photos and members&apos; uploads. Use photos the group is happy to share publicly.</p>
          <ul className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
            {shownPhotos.map((p) => (
              <li key={p.id}>
                <button type="button" aria-pressed={photo === p.full} onClick={() => setPhoto(p.full)} className={`block aspect-square w-full overflow-hidden rounded-lg border-2 ${photo === p.full ? "border-signal" : "border-transparent hover:border-signal/50"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.thumb} alt={`Photo from ${p.album}`} loading="lazy" className="size-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
          {photos.length > 18 ? (
            <button type="button" onClick={() => setMorePhotos((v) => !v)} className="mt-2 text-sm font-semibold text-signal underline underline-offset-4">
              {morePhotos ? "Show fewer" : `Show all ${photos.length} photos`}
            </button>
          ) : null}
        </section>

        <section aria-labelledby="words-heading" className="grid gap-3">
          <h2 id="words-heading" className="text-lg font-bold text-mist">3. The words</h2>
          <label className="grid gap-1 text-sm font-semibold text-mist">
            Headline
            <input value={headline} maxLength={32} onChange={(e) => setHeadline(e.target.value)} className="h-11 rounded-lg border border-ridge bg-night px-3 font-normal" />
          </label>
          <label className="grid gap-1 text-sm font-semibold text-mist">
            Line
            <textarea value={line} maxLength={120} rows={2} onChange={(e) => setLine(e.target.value)} className="rounded-lg border border-ridge bg-night px-3 py-2 font-normal" />
          </label>
          {occasion.native ? (
            <label className="flex items-center gap-2 text-sm text-mist">
              <input type="checkbox" checked={showNative} onChange={(e) => setShowNative(e.target.checked)} className="size-4 accent-[#E6D65C]" />
              Add &quot;{occasion.native.text}&quot;
            </label>
          ) : null}
        </section>
      </div>

      <div className="min-w-0 xl:sticky xl:top-24 xl:self-start">
        <div role="radiogroup" aria-label="Poster size" className="flex gap-2">
          {(Object.keys(POSTER_FORMATS) as PosterFormat[]).map((f) => (
            <button key={f} type="button" role="radio" aria-checked={format === f} onClick={() => setFormat(f)} className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${format === f ? "border-signal bg-signal text-night" : "border-ridge text-mist hover:border-signal/60"}`}>
              {POSTER_FORMATS[f].label}
            </button>
          ))}
        </div>
        <div ref={frame} className="mt-4 w-full">
          <div className="mx-auto overflow-hidden rounded-xl shadow-[0_20px_60px_rgba(0,0,0,.45)]" style={{ width: w * scale, height: h * scale }}>
            <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: w, height: h }}>
              <HolidayPoster ref={poster} occasion={occasion} format={format} photo={photo} headline={headline} line={line} showNative={showNative} year={year} />
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="button" onClick={() => void download()} disabled={busy}>
            <Download className="size-4" aria-hidden="true" />
            {busy ? "Making the image…" : `Download ${format === "feed" ? "feed post" : "story"}`}
          </Button>
          {format === "feed" ? (
            <Button
              type="button"
              variant="outline"
              disabled={!instagramReady || pending}
              title={instagramReady ? undefined : "Connect Instagram (INSTAGRAM_ACCESS_TOKEN) to post from here"}
              onClick={() => void run(async () => publishHolidayPoster({ occasionId: occasion.id, jpeg: await jpeg(), caption }))}
            >
              <Camera className="size-4" aria-hidden="true" />
              {pending ? "Publishing…" : "Post to Instagram"}
            </Button>
          ) : null}
        </div>
        {!instagramReady ? <p className="mt-2 text-xs text-lichen">Instagram isn&apos;t connected yet, so download the poster and post it from the Instagram app.</p> : null}
        <div className="mt-2"><FormMessage result={result} /></div>
        <div className="mt-5 rounded-xl border border-ridge bg-night/50 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold text-mist">Caption</p>
            <button type="button" onClick={() => void navigator.clipboard.writeText(caption).then(() => setCopied(true)).catch(() => setCopied(false))} className="inline-flex items-center gap-1 text-sm font-semibold text-signal">
              <Copy className="size-4" aria-hidden="true" /> {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <pre className="mt-2 whitespace-pre-wrap font-sans text-sm leading-6 text-lichen">{caption}</pre>
        </div>
      </div>
    </div>
  );
}
