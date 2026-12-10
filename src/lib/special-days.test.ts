import { describe, expect, it } from "vitest";
import { birthdayName, cleanSpecialDay, cleanSpecialDays, commonDays, MAX_PER_MONTH, mergeSpecialDays, profileSpecialDays, specialDayWhen } from "./special-days";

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

  it("reads a name out of a birthday label", () => {
    expect(birthdayName("Ammu's birthday")).toBe("Ammu");
    expect(birthdayName("Appa birthday")).toBe("Appa");
    expect(birthdayName("My birthday")).toBeNull();
    expect(birthdayName("Wedding anniversary")).toBeNull();
  });

  it("puts profile birthdays on the calendar and drops the same day typed by hand", () => {
    const profile = profileSpecialDays({ birthdayMonth: 3, birthdayDay: 14 }, [{ id: "f1", name: "Ammu Jose", birthdayMonth: 3, birthdayDay: 1 }, { id: "f2", name: "No Date", birthdayMonth: null, birthdayDay: null }]);
    expect(profile.map((d) => [d.label, d.month, d.day, d.source])).toEqual([
      ["Ammu's birthday", 2, 1, "profile"],
      ["My birthday", 2, 14, "profile"],
    ].sort((a, b) => (a[2] as number) - (b[2] as number)));
    const typed = cleanSpecialDays([{ month: 2, day: 1, label: "ammu birthday", kind: "birthday" }, { month: 2, day: 30, label: "Our anniversary", kind: "anniversary", own: true }]);
    const merged = mergeSpecialDays(profile, typed);
    expect(merged.map((d) => d.label)).toEqual(["Ammu's birthday", "My birthday", "Our anniversary"]);
    expect(merged[2].own).toBe(true);
  });
});
