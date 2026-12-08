import { describe, expect, it } from "vitest";
import { holidaySections, specialDaysSections } from "./year-summary";

describe("year summary", () => {
  it("lists the person's days with weekday and mark", () => {
    const s = specialDaysSections([{ id: "a", month: 2, day: 1, label: "Son's birthday", kind: "birthday" }]);
    expect(s).toEqual([{ title: "March", items: [{ when: "Mon 1 Mar", label: "Son's birthday", mark: "🎂" }] }]);
  });

  it("has the trip days, all 22 Tamil Nadu holidays and Kerala-only days", () => {
    const [trips, weekends, tn, kerala] = holidaySections();
    expect(trips.items.map((i) => i.when)).toEqual(["Tue 26 Jan", "Sun 15 Aug", "Sat 2 Oct"]);
    expect(tn.items).toHaveLength(22);
    expect(kerala.items.length).toBeGreaterThan(5);
    expect(kerala.items.some((i) => i.label === "റിപ്പബ്ലിക് ദിനം")).toBe(false);
    expect(weekends.items.some((i) => i.label.includes("take Mon 25 Jan off"))).toBe(true);
  });
});
