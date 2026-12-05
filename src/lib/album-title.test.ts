import { describe, expect, it } from "vitest";
import { albumTitle } from "./album-title";

describe("albumTitle", () => {
  it("turns Drive folder names into readable titles", () => {
    expect(albumTitle("Best_moments")).toBe("Best moments");
    expect(albumTitle("Nilavu 2k26")).toBe("Nilavu 2K26");
    expect(albumTitle("Meetup@Bessy_oct_2026")).toBe("Meetup at Bessy · Oct 2026");
    expect(albumTitle("Bali_2026")).toBe("Bali · 2026");
    expect(albumTitle("Tada_2024")).toBe("Tada · 2024");
    expect(albumTitle("Ponnonasancharam-2026-Sep")).toBe("Ponnonasancharam · Sep 2026");
  });

  it("leaves names that already read well alone", () => {
    expect(albumTitle("Ooty Parsons Valley")).toBe("Ooty Parsons Valley");
    expect(albumTitle("Skandhagiri")).toBe("Skandhagiri");
    expect(albumTitle("Banasura")).toBe("Banasura");
    expect(albumTitle("2026")).toBe("2026");
  });
});
