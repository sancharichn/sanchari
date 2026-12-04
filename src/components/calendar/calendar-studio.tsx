"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, FileDown, ImageDown, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MONTH_NAMES } from "@/lib/calendar-2027";
import { pickMonthPhotos, type CalendarPhoto } from "@/lib/calendar-photos";
import { MonthCard } from "./month-card";
import { PhotoPicker } from "./photo-picker";

const PIXEL_RATIO = 3; // 360 × 780 → 1080 × 2340, a phone lock screen

function save(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Each visitor's own 2027 calendar: random photos, any month as a wallpaper, the year as a PDF. */
export function CalendarStudio({ pool }: { pool: CalendarPhoto[] }) {
  // Same photos on the server and the first render, then a random mix in the browser.
  const [photos, setPhotos] = useState<number[]>(() => Array.from({ length: 12 }, (_, i) => i % pool.length));
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const cards = useRef<Array<HTMLDivElement | null>>([]);
  const warmed = useRef(false);

  useEffect(() => setPhotos(pickMonthPhotos(pool.length)), [pool.length]);

  const render = useCallback(async (month: number) => {
    const node = cards.current[month];
    if (!node) throw new Error("not ready");
    const { toJpeg } = await import("html-to-image");
    const opts = { pixelRatio: PIXEL_RATIO, quality: 0.9, cacheBust: false, width: 360, height: 780 };
    // Safari sometimes leaves images out of the first capture; a throwaway first pass fixes it.
    if (!warmed.current) {
      await toJpeg(node, opts).catch(() => null);
      warmed.current = true;
    }
    return toJpeg(node, opts);
  }, []);

  async function wallpaper(month: number) {
    setBusy(`m${month}`);
    setStatus(`Making your ${MONTH_NAMES[month]} wallpaper…`);
    try {
      save(await render(month), `sanchari-2027-${String(month + 1).padStart(2, "0")}-${MONTH_NAMES[month].toLowerCase()}.jpg`);
      setStatus(`${MONTH_NAMES[month]} saved. On a phone, open it and choose "Use as wallpaper".`);
    } catch {
      setStatus("That didn't work. Try again, or use another browser.");
    } finally {
      setBusy(null);
    }
  }

  async function wholeYear() {
    setBusy("pdf");
    try {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ unit: "pt", format: [360, 780], compress: true });
      for (let m = 0; m < 12; m++) {
        setStatus(`Making the PDF: ${MONTH_NAMES[m]}…`);
        const jpg = await render(m);
        if (m > 0) pdf.addPage([360, 780], "portrait");
        pdf.addImage(jpg, "JPEG", 0, 0, 360, 780, undefined, "FAST");
      }
      pdf.save("sanchari-calendar-2027.pdf");
      setStatus("Your 2027 calendar PDF is saved.");
    } catch {
      setStatus("The PDF didn't work. Try again, or save the months one by one.");
    } finally {
      setBusy(null);
    }
  }

  function changePhoto(month: number) {
    setPhotos((current) => {
      const unused = pool.map((_, i) => i).filter((n) => !current.includes(n));
      const next = [...current];
      next[month] = unused[Math.floor(Math.random() * unused.length)] ?? current[month];
      return next;
    });
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <Button size="lg" onClick={() => void wholeYear()} disabled={busy !== null}>
          <FileDown className="size-5" aria-hidden="true" />
          {busy === "pdf" ? "Making the PDF…" : "Download the year (PDF)"}
        </Button>
        <Button size="lg" variant="outline" onClick={() => setPhotos(pickMonthPhotos(pool.length))} disabled={busy !== null}>
          <Shuffle className="size-5" aria-hidden="true" />
          Shuffle the photos
        </Button>
      </div>
      <p role="status" aria-live="polite" className="mt-3 min-h-6 text-sm text-lichen">
        {status}
      </p>

      <ol className="mt-6 grid grid-cols-2 gap-x-2.5 gap-y-10 min-[421px]:gap-x-5 sm:grid-cols-3 lg:grid-cols-4">
        {MONTH_NAMES.map((name, m) => (
          <li key={name} className="flex flex-col items-center">
            {/* Shown at 60%; the card itself stays 360 × 780 so the download is full size. */}
            <div className="relative h-[468px] w-[216px] overflow-hidden rounded-[22px] shadow-lg ring-1 ring-ridge max-[420px]:h-[343px] max-[420px]:w-[158px] max-[420px]:rounded-[16px]">
              <div className="absolute left-0 top-0 origin-top-left scale-[0.6] max-[420px]:scale-[0.44]">
                <MonthCard
                  ref={(el) => {
                    cards.current[m] = el;
                  }}
                  month={m}
                  photo={pool[photos[m]].full}
                />
              </div>
            </div>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Button size="sm" onClick={() => void wallpaper(m)} disabled={busy !== null} aria-label={`Save ${name} as a wallpaper`}>
                {busy === `m${m}` ? <Download className="size-4 animate-pulse" aria-hidden="true" /> : <ImageDown className="size-4" aria-hidden="true" />}
                Wallpaper
              </Button>
              <PhotoPicker
                monthName={name}
                pool={pool}
                current={photos[m]}
                disabled={busy !== null}
                onPick={(index) => setPhotos((current) => current.map((p, i) => (i === m ? index : p)))}
                onRandom={() => changePhoto(m)}
              />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
