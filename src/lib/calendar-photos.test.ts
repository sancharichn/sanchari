import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CALENDAR_PHOTO_COUNT, calendarPhoto, pickMonthPhotos } from "./calendar-photos";

describe("calendar photos", () => {
  it("picks twelve different photos", () => {
    const picks = pickMonthPhotos();
    expect(picks).toHaveLength(12);
    expect(new Set(picks).size).toBe(12);
    expect(picks.every((n) => n >= 1 && n <= CALENDAR_PHOTO_COUNT)).toBe(true);
  });

  it("every numbered photo exists", () => {
    for (let n = 1; n <= CALENDAR_PHOTO_COUNT; n++) expect(existsSync(`public${calendarPhoto(n)}`)).toBe(true);
  });
});
