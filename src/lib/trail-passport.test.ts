import { describe, expect, it } from "vitest";
import { CHENNAI, distanceKm, placeCoords, projectPlaces, trailBadges, trailStats, type Stamp } from "./trail-passport";

const stamp = (location: string, kind: Stamp["kind"], start: string, days = 1): Stamp => ({
  tripId: location + start, title: location, location, kind, startDate: new Date(start), endDate: new Date(new Date(start).getTime() + (days - 1) * 86_400_000), href: "#", coords: placeCoords(location),
});

describe("trail passport", () => {
  it("finds places by name, preferring a planner map spot", () => {
    expect(placeCoords("Jawadhu Hills, Tiruvannamalai")?.lat).toBeCloseTo(12.58, 1);
    expect(placeCoords("Somewhere new")).toBeNull();
    expect(placeCoords("Somewhere new", "10.5,77.25")).toEqual({ lat: 10.5, lng: 77.25 });
  });

  it("measures distance from Chennai", () => {
    expect(Math.round(distanceKm(CHENNAI, placeCoords("Bengaluru")!))).toBeGreaterThan(280);
    expect(Math.round(distanceKm(CHENNAI, placeCoords("Bengaluru")!))).toBeLessThan(300);
  });

  it("adds up trips, days and places, and awards badges", () => {
    const stamps = [stamp("Nagalapuram", "TREK", "2025-03-16"), stamp("Yelagiri Hills", "STAY_BACK", "2025-07-12", 2), stamp("Kandy, Sri Lanka", "INTERNATIONAL", "2026-02-10", 5)];
    expect(trailStats(stamps)).toMatchObject({ trips: 3, days: 8, places: 3 });
    const earned = trailBadges(stamps).filter((b) => b.earned).map((b) => b.id);
    expect(earned).toEqual(expect.arrayContaining(["first", "trek", "stay", "abroad", "monsoon", "far"]));
    expect(earned).not.toContain("five");
    expect(trailBadges(stamps).find((b) => b.id === "five")?.progress).toBe("3 of 5");
  });

  it("keeps every place inside the map", () => {
    const at = projectPlaces([placeCoords("Kodaikanal")!, placeCoords("Hampi")!], 640, 420, 40);
    for (const p of [CHENNAI, placeCoords("Kodaikanal")!, placeCoords("Hampi")!].map(at)) {
      expect(p.x).toBeGreaterThanOrEqual(40);
      expect(p.x).toBeLessThanOrEqual(600);
      expect(p.y).toBeGreaterThanOrEqual(40);
      expect(p.y).toBeLessThanOrEqual(380);
    }
  });
});
