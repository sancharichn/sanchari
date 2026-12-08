import "server-only";
import { buildCalendarPool, type CalendarPhoto } from "@/lib/calendar-photos";
import { CALENDAR_UPLOAD_ALBUM, calendarUploadSrc } from "@/lib/calendar-upload";
import { getCalendarAlbums } from "@/lib/drive";
import { prisma } from "@/lib/prisma";

/** Photos members shared from the calendar page, newest first. Empty if the database can't be reached. */
async function memberUploads(): Promise<CalendarPhoto[]> {
  try {
    const rows = await prisma.calendarUpload.findMany({ orderBy: { createdAt: "desc" }, take: 300, select: { id: true } });
    return rows.map((r) => ({ id: `u-${r.id}`, thumb: calendarUploadSrc(r.id, "thumb"), full: calendarUploadSrc(r.id, "full"), album: CALENDAR_UPLOAD_ALBUM }));
  } catch {
    return [];
  }
}

/** The calendar's photos: its Google Drive folder (cached for ten minutes) or the bundled set, then members' uploads. */
export async function getCalendarPhotoPool(): Promise<CalendarPhoto[]> {
  const [albums, uploads] = await Promise.all([getCalendarAlbums(), memberUploads()]);
  return [...buildCalendarPool(albums), ...uploads];
}
