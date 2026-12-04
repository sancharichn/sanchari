import type { Metadata } from "next";
import { CalendarStudio } from "@/components/calendar/calendar-studio";
import { getCalendarPhotoPool } from "@/lib/calendar-photo-pool";

export const metadata: Metadata = {
  title: "2027 calendar",
  description:
    "Sanchari Chennai's 2027 calendar: Tamil Nadu and Kerala holidays, Malayalam dates, long weekends and the group's one-day trips, with members' photos. Save any month as a phone wallpaper or download the year.",
};

// The Drive listing is cached for ten minutes, like the gallery.
export const revalidate = 600;

export default async function CalendarPage() {
  const pool = await getCalendarPhotoPool();
  return (
    <main id="main" className="container py-14 md:py-20">
      <h1 className="stretch-wide text-4xl font-extrabold leading-none md:text-5xl">Your 2027 calendar</h1>
      <div className="measure mt-5 space-y-3 text-lg text-lichen">
        <p>
          Every Tamil Nadu public holiday, the long weekends, the days where one day of leave gives you four or five days
          off, and Sanchari&apos;s one-day trips on 26 January, 15 August and 2 October. Each day also shows its
          Malayalam date, with the Malayalam month and year and Kerala&apos;s holidays, Onam and Vishu.
        </p>
        <p>
          The photos come from Sanchari&apos;s calendar photo folder on Google Drive, the same one the home page uses,
          and are mixed differently for each of you. Press <strong className="text-mist">Photo</strong> under any month
          to choose your favourite from that folder instead. Then save that month as a phone wallpaper, or download the whole year as a
          PDF to print.
        </p>
      </div>
      <div className="mt-10">
        <CalendarStudio pool={pool} />
      </div>
      <p className="mt-14 text-xs text-lichen">
        Holidays from the Tamil Nadu Government list, G.O.(Ms.) No.613, Public (Miscellaneous) Department, 6 October 2026,
        and the Kerala Government list, G.O.(P) No.22/2026/GAD, 1 October 2026. Malayalam dates follow the sankramam rule.
      </p>
    </main>
  );
}
