/** Photos in public/calendar/photos, numbered 01.jpg upwards. */
export const CALENDAR_PHOTO_COUNT = 59;

export const calendarPhoto = (n: number) => `/calendar/photos/${String(n).padStart(2, "0")}.jpg`;

/** Twelve different photos in a random order, one per month. `random` is injectable for tests. */
export function pickMonthPhotos(random: () => number = Math.random, count = CALENDAR_PHOTO_COUNT): number[] {
  const all = Array.from({ length: count }, (_, i) => i + 1);
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all.slice(0, 12);
}
