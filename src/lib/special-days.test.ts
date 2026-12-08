import { describe, expect, it } from "vitest";
import { cleanSpecialDay, cleanSpecialDays, commonDays, MAX_PER_MONTH, specialDayWhen } from "./special-days";

describe("special days", () => {
  it("cleans entries and rejects impossible dates", () => {
    expect(cleanSpecialDay({ month: 2, day: 1, label: "  Son's   birthday ", kind: "birthday" })).toMatchObject({
      month: 2,
      day: 1,
      label: "Son's birthday",
      kind: "birthday",
    });
    expect(cleanSpecialDay({ month: 1, day: 29, label: "x" })).toBeNull(); // 2027 is not a leap year
    expect(cleanSpecialDay({ month: 12, day: 1, label: "x" })).toBeNull();
    expect(cleanSpecialDay({ month: 3, day: 2, label: "   " })).toBeNull();
    expect(cleanSpecialDay({ month: 3, day: 2, label: "x", kind: "party" })?.kind).toBe("other");
  });

  it("sorts, drops repeats and keeps at most six a month", () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ month: 2, day: i + 1, label: `Day ${i}` }));
    const list = cleanSpecialDays([{ month: 2, day: 30, label: "Wedding anniversary", kind: "anniversary" }, ...many, many[0]]);
    expect(list).toHaveLength(MAX_PER_MONTH);
    expect(list.map((d) => d.day)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("knows the 2027 dates of common days", () => {
    const days = Object.fromEntries(commonDays().map((d) => [d.label, `${d.month + 1}-${d.day}`]));
    expect(days["Mother's Day"]).toBe("5-9");
    expect(days["Father's Day"]).toBe("6-20");
    expect(days["Friendship Day"]).toBe("8-1");
  });

  it("names the weekday", () => {
    expect(specialDayWhen({ id: "a", month: 2, day: 1, label: "x", kind: "other" })).toBe("Mon 1");
  });
});
