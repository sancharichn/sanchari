"use client";

import { Printer, X } from "lucide-react";
import type { CalendarLayout } from "./month-card";

const GUIDES: Record<CalendarLayout, { title: string; steps: string[] }> = {
  desk: {
    title: "Print your desk calendar",
    steps: [
      "Take the PDF to any photo studio or print shop (or print at home on a colour printer).",
      "Ask for 9 × 6 inch pages, landscape, on thick matte card (250–300 gsm), printed at 100% size with no borders.",
      "Ask them to spiral-bind it at the top on a desk stand (a tent calendar). The last two pages list your special days and the year's holidays.",
    ],
  },
  wall: {
    title: "Print your wall calendar",
    steps: [
      "Take the PDF to any photo studio or print shop, or print at home on a colour printer.",
      "Print on A4, portrait, on thick matte paper (200–250 gsm), at 100% size (\"actual size\", not \"fit to page\").",
      "Ask for wire binding at the top with a hanger, or clip the pages together. The last two pages list your special days and the year's holidays.",
    ],
  },
  phone: {
    title: "This size is for screens",
    steps: [
      "Phone-size pages are made to swipe through on a phone or tablet.",
      "To print a calendar for your desk or wall, choose Desk calendar or Wall calendar in Print size and download again.",
    ],
  },
};

/** What to do with the PDF next: shown once it's saved. */
export function PrintGuide({ size, onClose }: { size: CalendarLayout; onClose: () => void }) {
  const guide = GUIDES[size];
  return (
    <section
      aria-labelledby="print-guide-heading"
      className="relative mt-2 rounded-panel border border-signal/40 bg-signal/[0.06] p-5 sm:p-6"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close the printing tips"
        className="absolute right-3 top-3 grid size-8 place-items-center rounded-full text-lichen hover:bg-white/10 hover:text-mist"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
      <h2 id="print-guide-heading" className="flex items-center gap-2 pr-8 text-lg font-bold text-mist">
        <Printer className="size-5 text-signal" aria-hidden="true" />
        Your PDF is saved. {guide.title}
      </h2>
      <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-mist/90">
        {guide.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </section>
  );
}
