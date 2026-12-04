import "server-only";
import { buildCalendarPool, type CalendarPhoto } from "@/lib/calendar-photos";
import { getCalendarAlbums } from "@/lib/drive";

/** The calendar's photos from its Google Drive folder (cached for ten minutes), or the bundled set. */
export async function getCalendarPhotoPool(): Promise<CalendarPhoto[]> {
  return buildCalendarPool(await getCalendarAlbums());
}
