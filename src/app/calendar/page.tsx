import type { Metadata } from "next";
import { CalendarStudio } from "@/components/calendar/calendar-studio";

export const metadata: Metadata = {
  title: "2027 calendar",
  description:
    "Sanchari Chennai's 2027 calendar: Tamil Nadu public holidays, long weekends and the group's one-day trips, with members' photos. Save any month as a phone wallpaper or download the year.",
};

export default function CalendarPage() {
  return (
    <main id="main" className="container py-14 md:py-20">
      <h1 className="stretch-wide text-4xl font-extrabold leading-none md:text-5xl">Your 2027 calendar</h1>
      <div className="measure mt-5 space-y-3 text-lg text-lichen">
        <p>
          Every Tamil Nadu public holiday, the long weekends, the days where one day of leave gives you four or five days
          off, and Sanchari&apos;s one-day trips on 26 January, 15 August and 2 October.
        </p>
        <p>
          The photos come from members&apos; trips and are mixed differently for each of you. Save any month as a phone
          wallpaper, or download the whole year as a PDF.
        </p>
      </div>
      <div className="mt-10">
        <CalendarStudio />
      </div>
      <p className="mt-14 text-xs text-lichen">
        Holidays from the Tamil Nadu Government list, G.O.(Ms.) No.613, Public (Miscellaneous) Department, 6 October 2026.
      </p>
    </main>
  );
}
