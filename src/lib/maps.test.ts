import { describe, expect, it } from "vitest";
import { cleanMapsUrl, isShortMapsUrl, mapQueryFromUrl, mapsUrlForCoords } from "./maps";

describe("google maps links", () => {
  it("accepts share links, even with the place name in front", () => {
    expect(cleanMapsUrl("Kolukkumalai Tea Estate https://maps.app.goo.gl/AbC123xyz")).toBe("https://maps.app.goo.gl/AbC123xyz");
    expect(cleanMapsUrl("www.google.com/maps/place/Ooty")).toBe("https://www.google.com/maps/place/Ooty");
    expect(isShortMapsUrl("https://maps.app.goo.gl/AbC123xyz")).toBe(true);
  });

  it("refuses links that aren't Google Maps", () => {
    expect(cleanMapsUrl("https://example.com/maps/place/x")).toBeNull();
    expect(cleanMapsUrl("https://www.google.com/search?q=ooty")).toBeNull();
    expect(cleanMapsUrl("javascript:alert(1)")).toBeNull();
    expect(cleanMapsUrl("not a link")).toBeNull();
  });

  it("finds the spot in a full link", () => {
    expect(mapQueryFromUrl("https://www.google.com/maps/place/Kodaikanal/@10.2381,77.4892,14z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d10.2380989!4d77.4891934")).toBe("10.238099,77.489193");
    expect(mapQueryFromUrl("https://www.google.com/maps?q=13.0827,80.2707")).toBe("13.082700,80.270700");
    expect(mapQueryFromUrl("https://www.google.com/maps/search/?api=1&query=Yelagiri+Hills")).toBe("Yelagiri Hills");
    expect(mapQueryFromUrl("https://www.google.com/maps/place/Jawadhu+Hills")).toBe("Jawadhu Hills");
    expect(mapQueryFromUrl(mapsUrlForCoords(12.5, 78.75))).toBe("12.500000,78.750000");
  });
});
