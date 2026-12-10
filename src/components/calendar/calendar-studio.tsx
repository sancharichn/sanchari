"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, FileDown, ImageDown, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MONTH_NAMES } from "@/lib/calendar-2027";
import { specialDaysIn } from "@/lib/special-days";
import { ART_STYLES, type ArtStyle } from "@/lib/art-styles";
import { artwork } from "./artwork";
import { pickMonthPhotos, type CalendarPhoto } from "@/lib/calendar-photos";
import { MonthCard, type CalendarLayout } from "./month-card";
import { PrintGuide } from "./print-guide";
import { YearSummaryPage } from "./year-summary-page";
import { holidaySections, specialDaysSections } from "@/lib/year-summary";
import { PhotoPicker } from "./photo-picker";
import type { DrivePickerConfig } from "./drive-picker";
import { SpecialDaysEditor } from "./special-days-editor";
import { useSpecialDays } from "./use-special-days";
import { WallpaperSheet, canShareFile, phoneKind, type PhoneKind, type Wallpaper } from "./wallpaper-sheet";

const PIXEL_RATIO = 3; // 360 × 780 → 1080 × 2340, a phone lock screen; prints come out near 216 dpi

/** PDF page sizes in points (1/72 in). */
const PRINT_SIZES: Record<CalendarLayout, { w: number; h: number; label: string }> = {
  desk: { w: 648, h: 432, label: "Desk calendar, 9 × 6 in" },
  wall: { w: 595, h: 842, label: "Wall calendar, A4" },
  phone: { w: 360, h: 780, label: "Phone screen size" },
};

function save(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

async function toFile(dataUrl: string, filename: string) {
  const blob = await (await fetch(dataUrl)).blob();
  return new File([blob], filename, { type: "image/jpeg" });
}

/** Each visitor's own 2027 calendar: random photos, any month as a wallpaper, the year as a PDF. */
export function CalendarStudio({ pool, drive = null }: { pool: CalendarPhoto[]; drive?: DrivePickerConfig | null }) {
  // Same photos on the server and the first render, then a random mix in the browser.
  const [photos, setPhotos] = useState<number[]>(() => Array.from({ length: 12 }, (_, i) => i % pool.length));
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const cards = useRef<Array<HTMLDivElement | null>>([]);
  const warmed = useRef(false);
  const [sheet, setSheet] = useState<{ wallpaper: Wallpaper; kind: PhoneKind; shared: boolean } | null>(null);
  const specialDays = useSpecialDays();
  // A photo someone added themselves for a month (from their device or their Drive), kept in this tab only.
  const [own, setOwn] = useState<Array<string | null>>(() => Array.from({ length: 12 }, () => null));
  const setOwnPhoto = useCallback((month: number, src: string | null) => {
    setOwn((current) => {
      const old = current[month];
      if (old?.startsWith("blob:") && old !== src) URL.revokeObjectURL(old);
      return current.map((p, i) => (i === month ? src : p));
    });
  }, []);
  const [showLogo, setShowLogo] = useState(true);
  const [printSize, setPrintSize] = useState<CalendarLayout>("desk");
  const [printLayout, setPrintLayout] = useState<CalendarLayout | null>(null);
  const [printed, setPrinted] = useState<CalendarLayout | null>(null);
  const printSheet = useRef<HTMLDivElement>(null);
  // Photo-to-artwork style per month, and the redrawn photo once it's ready.
  const [styles, setStyles] = useState<ArtStyle[]>(() => Array.from({ length: 12 }, () => "original"));
  const [styled, setStyled] = useState<Record<string, string>>({});

  useEffect(() => setPhotos(pickMonthPhotos(pool.length)), [pool.length]);

  const base = useCallback((m: number) => own[m] ?? pool[photos[m]].full, [own, pool, photos]);
  const styleKey = (m: number) => `${styles[m]}|${base(m)}`;
  useEffect(() => {
    for (let m = 0; m < 12; m++) {
      if (styles[m] === "original") continue;
      const key = `${styles[m]}|${base(m)}`;
      void artwork(base(m), styles[m])
        .then((url) => setStyled((current) => (current[key] === url ? current : { ...current, [key]: url })))
        .catch(() => setStatus("One photo couldn't be turned into artwork; it stays as a photo."));
    }
  }, [styles, base]);
  const photoFor = (m: number) => (styles[m] === "original" ? base(m) : (styled[styleKey(m)] ?? base(m)));
  const stylePending = (m: number) => styles[m] !== "original" && !styled[styleKey(m)];

  /** Waits until every styled photo is drawn and on the page, before a wallpaper or the PDF is made. */
  async function stylesReady(months: number[]) {
    if (months.every((m) => !stylePending(m))) return;
    setStatus("Turning your photos into artwork…");
    await Promise.all(months.map((m) => artwork(base(m), styles[m]).catch(() => null)));
    await new Promise((r) => setTimeout(r, 120));
  }

  const capture = useCallback(async (node: HTMLElement, width: number, height: number) => {
    const { toJpeg } = await import("html-to-image");
    const opts = { pixelRatio: PIXEL_RATIO, quality: 0.9, cacheBust: false, width, height };
    // Safari sometimes leaves images out of the first capture; a throwaway first pass fixes it.
    if (!warmed.current) {
      await toJpeg(node, opts).catch(() => null);
      warmed.current = true;
    }
    return toJpeg(node, opts);
  }, []);
  const render = useCallback(
    async (month: number) => {
      const node = cards.current[month];
      if (!node) throw new Error("not ready");
      return capture(node, 360, 780);
    },
    [capture],
  );

  /** Opens the phone's Share menu. Returns false when the browser wants a fresh tap first. */
  async function share(wallpaper: Wallpaper, kind: PhoneKind) {
    try {
      await navigator.share({ files: [wallpaper.file], title: `Sanchari 2027 · ${wallpaper.monthName}` });
      setSheet({ wallpaper, kind, shared: true });
    } catch {
      // They closed the Share menu, or the browser wanted a fresh tap because making the
      // picture took a moment (NotAllowedError). Either way, offer a button to share it.
      setSheet({ wallpaper, kind, shared: false });
    }
  }

  async function wallpaper(month: number) {
    setBusy(`m${month}`);
    setStatus(`Making your ${MONTH_NAMES[month]} wallpaper…`);
    const filename = `sanchari-2027-${String(month + 1).padStart(2, "0")}-${MONTH_NAMES[month].toLowerCase()}.jpg`;
    try {
      await stylesReady([month]);
      const url = await render(month);
      const kind = phoneKind();
      const file = kind ? await toFile(url, filename) : null;
      if (kind && file && canShareFile(file)) {
        setStatus("");
        await share({ monthName: MONTH_NAMES[month], url, file }, kind);
      } else {
        save(url, filename);
        setStatus(`${MONTH_NAMES[month]} saved. On a phone, open it and choose "Use as wallpaper".`);
      }
    } catch {
      setStatus("That didn't work. Try again, or use another browser.");
    } finally {
      setBusy(null);
    }
  }

  async function wholeYear() {
    const size = PRINT_SIZES[printSize];
    setBusy("pdf");
    setPrinted(null);
    try {
      await stylesReady(Array.from({ length: 12 }, (_, m) => m));
      // Draw the print pages off screen at their own size, then wait for every photo in them.
      setPrintLayout(printSize);
      await new Promise((r) => setTimeout(r, 60));
      const sheet = printSheet.current;
      if (!sheet) throw new Error("no print sheet");
      await Promise.all(
        Array.from(sheet.querySelectorAll("img")).map((img) =>
          img.complete
            ? null
            : new Promise((r) => {
                img.addEventListener("load", r, { once: true });
                img.addEventListener("error", r, { once: true });
              }),
        ),
      );
      const pages = Array.from(sheet.children) as HTMLElement[];
      const { jsPDF } = await import("jspdf");
      const orientation = size.w > size.h ? "landscape" : "portrait";
      const pdf = new jsPDF({ unit: "pt", format: [size.w, size.h], orientation, compress: true });
      for (let i = 0; i < pages.length; i++) {
        setStatus(i < 12 ? `Making the PDF: ${MONTH_NAMES[i]}…` : "Making the PDF: the last pages…");
        const jpg = await capture(pages[i], size.w, size.h);
        if (i > 0) pdf.addPage([size.w, size.h], orientation);
        pdf.addImage(jpg, "JPEG", 0, 0, size.w, size.h, undefined, "FAST");
      }
      pdf.save(`sanchari-calendar-2027-${printSize}.pdf`);
      setStatus("");
      setPrinted(printSize);
    } catch {
      setStatus("The PDF didn't work. Try again, or save the months one by one.");
    } finally {
      setPrintLayout(null);
      setBusy(null);
    }
  }

  function changePhoto(month: number) {
    setOwnPhoto(month, null);
    setPhotos((current) => {
      const unused = pool.map((_, i) => i).filter((n) => !current.includes(n));
      const next = [...current];
      next[month] = unused[Math.floor(Math.random() * unused.length)] ?? current[month];
      return next;
    });
  }

  return (
    <div>
      <SpecialDaysEditor days={specialDays.days} profileDays={specialDays.profileDays} onProfileDays={specialDays.setProfileDays} onChange={specialDays.update} saveState={specialDays.saveState} signedIn={specialDays.signedIn} />
      <div className="mt-8 flex flex-wrap gap-3">
        <label className="flex items-center gap-2 text-sm font-semibold text-mist">
          Print size
          <select
            value={printSize}
            onChange={(e) => setPrintSize(e.target.value as CalendarLayout)}
            disabled={busy !== null}
            className="h-12 rounded-lg border border-ridge bg-night px-3 font-normal text-mist"
          >
            {(Object.keys(PRINT_SIZES) as CalendarLayout[]).map((key) => (
              <option key={key} value={key}>
                {PRINT_SIZES[key].label}
              </option>
            ))}
          </select>
        </label>
        <Button size="lg" onClick={() => void wholeYear()} disabled={busy !== null}>
          <FileDown className="size-5" aria-hidden="true" />
          {busy === "pdf" ? "Making the PDF…" : "Download the year (PDF)"}
        </Button>
        <Button
          size="lg"
          variant="outline"
          onClick={() => setPhotos(pickMonthPhotos(pool.length))}
          disabled={busy !== null}
        >
          <Shuffle className="size-5" aria-hidden="true" />
          Shuffle the photos
        </Button>
      </div>
      <label className="mt-4 flex w-fit items-center gap-2.5 text-sm font-semibold text-mist">
        Photo style for every month
        <select
          value={styles.every((st) => st === styles[0]) ? styles[0] : ""}
          onChange={(e) => e.target.value && setStyles(Array.from({ length: 12 }, () => e.target.value as ArtStyle))}
          disabled={busy !== null}
          className="h-10 rounded-lg border border-ridge bg-night px-3 font-normal text-mist"
        >
          {styles.every((st) => st === styles[0]) ? null : <option value="">Mixed</option>}
          {ART_STYLES.map((st) => (
            <option key={st.value} value={st.value}>
              {st.label}
            </option>
          ))}
        </select>
      </label>
      <label className="mt-4 flex w-fit cursor-pointer items-center gap-2.5 text-sm font-semibold text-mist">
        <input
          type="checkbox"
          checked={showLogo}
          onChange={(e) => setShowLogo(e.target.checked)}
          className="size-4 accent-[#d8c968]"
        />
        Show the Sanchari logo on the photos
      </label>
      <p role="status" aria-live="polite" className="mt-3 min-h-6 text-sm text-lichen">
        {status}
      </p>

      {printed ? <PrintGuide size={printed} onClose={() => setPrinted(null)} /> : null}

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
                  photo={photoFor(m)}
                  specialDays={specialDaysIn(specialDays.all, m)}
                  showLogo={showLogo}
                />
              </div>
              {stylePending(m) ? (
                <span className="absolute inset-x-0 top-1/3 mx-auto w-fit rounded-full bg-night/80 px-3 py-1 text-xs font-semibold text-mist">
                  Making artwork…
                </span>
              ) : null}
            </div>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Button
                size="sm"
                onClick={() => void wallpaper(m)}
                disabled={busy !== null}
                aria-label={`Save ${name} as a wallpaper`}
              >
                {busy === `m${m}` ? (
                  <Download className="size-4 animate-pulse" aria-hidden="true" />
                ) : (
                  <ImageDown className="size-4" aria-hidden="true" />
                )}
                Wallpaper
              </Button>
              <PhotoPicker
                monthName={name}
                pool={pool}
                current={own[m] ? -1 : photos[m]}
                disabled={busy !== null}
                onPick={(index) => {
                  setOwnPhoto(m, null);
                  setPhotos((current) => current.map((p, i) => (i === m ? index : p)));
                }}
                onOwn={(src) => setOwnPhoto(m, src)}
                signedIn={specialDays.signedIn}
                drive={drive}
                onRandom={() => changePhoto(m)}
              />
              <label className="sr-only" htmlFor={`style-${m}`}>
                {name} photo style
              </label>
              <select
                id={`style-${m}`}
                value={styles[m]}
                onChange={(e) => setStyles((current) => current.map((st, i) => (i === m ? (e.target.value as ArtStyle) : st)))}
                disabled={busy !== null}
                className="h-9 max-w-[9.5rem] rounded-lg border border-ridge bg-night px-2 text-sm text-mist"
              >
                {ART_STYLES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {st.label}
                  </option>
                ))}
              </select>
            </div>
          </li>
        ))}
      </ol>
      {printLayout ? (
        <div ref={printSheet} aria-hidden="true" className="pointer-events-none fixed left-[-20000px] top-0">
          {MONTH_NAMES.map((name, m) => (
            <MonthCard
              key={name}
              month={m}
              photo={photoFor(m)}
              specialDays={specialDaysIn(specialDays.all, m)}
              showLogo={showLogo}
              layout={printLayout}
            />
          ))}
          {specialDays.all.length ? (
            <YearSummaryPage
              title="Your special days"
              sections={specialDaysSections(specialDays.all)}
              layout={printLayout}
              showLogo={showLogo}
            />
          ) : null}
          <YearSummaryPage
            title="Holidays and Sanchari days"
            sections={holidaySections()}
            layout={printLayout}
            showLogo={showLogo}
          />
        </div>
      ) : null}
      {sheet ? (
        <WallpaperSheet
          wallpaper={sheet.wallpaper}
          kind={sheet.kind}
          shared={sheet.shared}
          onShare={() => void share(sheet.wallpaper, sheet.kind)}
          onClose={() => setSheet(null)}
        />
      ) : null}
    </div>
  );
}
