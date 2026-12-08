/** Rules for photos members share into the calendar's "Members' uploads" album (browser and server). */
export const CALENDAR_UPLOAD_MAX_SIDE = 2000;
export const CALENDAR_UPLOAD_THUMB_SIDE = 480;
export const CALENDAR_UPLOAD_MAX_BYTES = 3_000_000;
export const CALENDAR_UPLOAD_THUMB_MAX_BYTES = 300_000;
/** Each member can share this many at a time. */
export const CALENDAR_UPLOADS_PER_MEMBER = 24;
export const CALENDAR_UPLOAD_ALBUM = "Members' uploads";
export const calendarUploadSrc = (id: string, size: "full" | "thumb") => `/api/calendar-uploads/${id}${size === "thumb" ? "?size=thumb" : ""}`;
