import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CALENDAR_PHOTO_COUNT, buildCalendarPool, calendarPhoto, pickMonthPhotos } from "./calendar-photos";

const img = (id: string, width: number | null = 2000, height: number | null = 1500) => ({
  id,
  src: { 480: `/t/${id}`, 960: `/m/${id}`, 1600: `/f/${id}` },
  width,
  height,
});

describe("calendar photos", () => {
  it("picks twelve different photos from the pool", () => {
    const picks = pickMonthPhotos(40);
    expect(picks).toHaveLength(12);
    expect(new Set(picks).size).toBe(12);
    expect(picks.every((n) => n >= 0 && n < 40)).toBe(true);
    expect(pickMonthPhotos(5)).toHaveLength(12);
  });

  it("uses only the calendar folder's photos, without repeats or small images", () => {
    const albums = [
      { name: "Calendar photos", images: [img("hero"), ...Array.from({ length: 3 }, (_, i) => img(`g${i}`))] },
      { name: "Jawadhu Hills", images: [img("g0"), img("tiny", 640, 480), img("unknown", null, null)] },
    ];
    const pool = buildCalendarPool(albums);
    expect(pool[0]).toMatchObject({ id: "hero", full: "/f/hero", thumb: "/t/hero", album: "Calendar photos" });
    expect(pool).toHaveLength(5);
    expect(pool.map((p) => p.id)).not.toContain("tiny");
    expect(pool.filter((p) => p.id === "g0")).toHaveLength(1);
    expect(pool.find((p) => p.id === "unknown")?.album).toBe("Jawadhu Hills");
    expect(pool.some((p) => p.id.startsWith("bundled-"))).toBe(false);
  });

  it("falls back to the bundled members' photos only when the folder gives nothing", () => {
    const pool = buildCalendarPool([{ name: "Calendar photos", images: [img("tiny", 640, 480)] }]);
    expect(pool).toHaveLength(CALENDAR_PHOTO_COUNT);
    expect(pool[0].full).toBe("/calendar/photos/01.jpg");
  });

  it("every bundled photo exists", () => {
    for (let n = 1; n <= CALENDAR_PHOTO_COUNT; n++) expect(existsSync(`public${calendarPhoto(n)}`)).toBe(true);
  });
});
