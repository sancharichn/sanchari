/**
 * Photos for the 2027 calendar. They come from the same Google Drive as the home page: the
 * landing folder and every gallery album. The members' photos bundled in public/calendar/photos
 * (numbered 01.jpg upwards) are only a fallback for when Drive can't be reached.
 */
export const CALENDAR_PHOTO_COUNT = 59;

export const calendarPhoto = (n: number) => `/calendar/photos/${String(n).padStart(2, "0")}.jpg`;

/** One photo the calendar can use: a small preview for pickers and a large one for the month page. */
export type CalendarPhoto = { id: string; thumb: string; full: string; album: string };

type DriveImage = { id: string; src: Record<480 | 960 | 1600, string>; width: number | null; height: number | null };

/** Photos smaller than this on their short side would look soft on a phone screen. */
const MIN_SHORT_SIDE = 900;
const MAX_POOL = 600;

export function bundledCalendarPhotos(): CalendarPhoto[] {
  return Array.from({ length: CALENDAR_PHOTO_COUNT }, (_, i) => {
    const src = calendarPhoto(i + 1);
    return { id: `bundled-${i + 1}`, thumb: src, full: src, album: "Members' photos" };
  });
}

/**
 * Landing photos first, then every gallery album, without repeats or small images. Tops up
 * with the bundled photos when Drive gives fewer than a year's worth.
 */
export function buildCalendarPool(landing: DriveImage[], albums: Array<{ name: string; images: DriveImage[] }>): CalendarPhoto[] {
  const seen = new Set<string>();
  const pool: CalendarPhoto[] = [];
  const add = (image: DriveImage, album: string) => {
    if (seen.has(image.id) || pool.length >= MAX_POOL) return;
    if (image.width && image.height && Math.min(image.width, image.height) < MIN_SHORT_SIDE) return;
    seen.add(image.id);
    pool.push({ id: image.id, thumb: image.src[480], full: image.src[1600], album });
  };
  for (const image of landing) add(image, "Home page");
  for (const album of albums) for (const image of album.images) add(image, album.name === "Latest" ? "Gallery" : album.name);
  return pool.length >= 12 ? pool : [...pool, ...bundledCalendarPhotos()];
}

/** Twelve different picks (indexes into a pool) in a random order. `random` is injectable for tests. */
export function pickMonthPhotos(poolSize: number, random: () => number = Math.random): number[] {
  const all = Array.from({ length: poolSize }, (_, i) => i);
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  const picks = all.slice(0, 12);
  // A pool smaller than twelve repeats photos rather than leaving months blank.
  while (picks.length < 12 && poolSize > 0) picks.push(picks[picks.length % poolSize]);
  return picks;
}
