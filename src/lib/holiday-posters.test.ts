import { describe, expect, it } from "vitest";
import { OCCASIONS, posterCaption, upcomingOccasions } from "./holiday-posters";

describe("holiday posters", () => {
  it("lists the year's days, coming ones first and past ones last", () => {
    const list = upcomingOccasions({ year: 2027, month: 9, day: 1 }, 2027);
    expect(list[0].id).toBe("onam");
    expect(list[0].daysUntil).toBe(11);
    expect(list.at(-1)!.daysUntil).toBeLessThan(0);
    expect(new Set(OCCASIONS.map((o) => o.id)).size).toBe(OCCASIONS.length);
  });

  it("writes a caption with the greeting and the group's tags", () => {
    const onam = OCCASIONS.find((o) => o.id === "onam")!;
    const caption = posterCaption(onam);
    expect(caption).toContain("Happy Onam");
    expect(caption).toContain("ഓണാശംസകൾ");
    expect(caption).toContain("#SanchariChennai");
    expect(caption.length).toBeLessThan(2200);
  });
});
