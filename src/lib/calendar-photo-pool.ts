import "server-only";
import { buildCalendarPool, type CalendarPhoto } from "@/lib/calendar-photos";
import { getGallery, getLandingPhotos } from "@/lib/drive";

/** The calendar's photos from the site's Google Drive (cached with the gallery), or the bundled set. */
export async function getCalendarPhotoPool(): Promise<CalendarPhoto[]> {
  const [landing, albums] = await Promise.all([getLandingPhotos(60), getGallery()]);
  return buildCalendarPool(landing, albums);
}
