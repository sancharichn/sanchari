import type { Metadata } from "next";
import { PageOpening } from "@/components/site/page-opening";
import { drivePickerConfig } from "@/lib/drive-picker-config";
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
    <main id="main">
      <PageOpening title="Your 2027 calendar" photo={51}>
        <p>
          Plan your year with Sanchari. This calendar shows every public holiday in Chennai and Kerala, the long
          weekends worth a trip, and the days when one day of leave gives you four or five days off. Each day also
          carries its Malayalam date, with Onam, Vishu and the Malayalam months marked.
        </p>
      </PageOpening>
      <div className="mobile-glass-screen container py-10 md:py-14">
      <div className="measure space-y-3 text-lg text-lichen">
        <p>Keep 26 January, 15 August and 2 October free. Those are Sanchari&apos;s one-day trips.</p>
        <p>
          Make it yours. Add your family&apos;s birthdays, anniversaries and other special days below. Press{" "}
          <strong className="text-mist">Photo</strong> under any month to choose a picture from our trips, or one of
          your own from your phone or Google Drive, and turn it into a sketch, watercolour or poster if you like. Then
          save any month as your phone wallpaper, or download the whole year as a desk or wall calendar and print it
          at any photo studio or print shop. Have a favourite shot from a Sanchari trip? Add it to the Sanchari photo
          Drive and it will be here for you to pick within a few minutes.
        </p>
      </div>
      <div className="mt-10">
        <CalendarStudio pool={pool} drive={drivePickerConfig()} />
      </div>
      <p className="mt-14 text-xs text-lichen">
        Holidays from the Tamil Nadu Government list, G.O.(Ms.) No.613, Public (Miscellaneous) Department, 6 October
        2026, and the Kerala Government list, G.O.(P) No.22/2026/GAD, 1 October 2026. Malayalam dates follow the
        sankramam rule.
      </p>
      </div>
    </main>
  );
}
