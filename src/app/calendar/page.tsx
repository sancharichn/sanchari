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
          Plan your year with Sanchari. This calendar shows every public holiday in Chennai and Kerala, the long
          weekends worth a trip, and the days when one day of leave gives you four or five days off. Each day also
          carries its Malayalam date, with Onam, Vishu and the Malayalam months marked.
        </p>
        <p>Keep 26 January, 15 August and 2 October free. Those are Sanchari&apos;s one-day trips.</p>
        <p>
          Make it yours. Press <strong className="text-mist">Photo</strong> under any month to choose a picture from our
          trips, then save that month as your phone wallpaper or download the whole year to print. Have a favourite shot
          from a Sanchari trip? Add it to the Sanchari photo Drive and it will be here for you to pick within a few
          minutes.
        </p>
      </div>
      <div className="mt-10">
        <CalendarStudio pool={pool} />
      </div>
      <p className="mt-14 text-xs text-lichen">
        Holidays from the Tamil Nadu Government list, G.O.(Ms.) No.613, Public (Miscellaneous) Department, 6 October
        2026, and the Kerala Government list, G.O.(P) No.22/2026/GAD, 1 October 2026. Malayalam dates follow the
        sankramam rule.
      </p>
    </main>
  );
}
