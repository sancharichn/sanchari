import type { Metadata } from "next";
import { PosterStudio } from "@/components/admin/poster-studio";
import { CALENDAR_YEAR } from "@/lib/calendar-2027";
import { getCalendarPhotoPool } from "@/lib/calendar-photo-pool";
import { indiaBirthdayDate } from "@/lib/email-content";
import { upcomingOccasions } from "@/lib/holiday-posters";
import { instagramPublishingConfigured } from "@/lib/instagram-publish";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Holiday posters", robots: { index: false } };

/** Standard Instagram greeting posters for the year's festivals and national days. */
export default async function PostersPage() {
  await requireAdmin();
  const photos = await getCalendarPhotoPool();
  return (
    <main id="main" className="container py-10 md:py-14 xl:max-w-[1360px]">
      <p className="text-sm text-signal">Instagram</p>
      <h1 className="text-3xl font-bold">Holiday posters</h1>
      <p className="mt-2 max-w-3xl text-sm text-lichen">
        One standard Sanchari design for every festival and national day in {CALENDAR_YEAR}: pick the day and a trip photo, check the words and
        download a feed post or a story. Post it a day early or on the morning itself.
      </p>
      <div className="mt-8">
        <PosterStudio occasions={upcomingOccasions(indiaBirthdayDate(), CALENDAR_YEAR)} photos={photos} year={CALENDAR_YEAR} instagramReady={instagramPublishingConfigured()} />
      </div>
    </main>
  );
}
