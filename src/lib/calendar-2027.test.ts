import { describe, expect, it } from "vitest";
import { HOLIDAYS_2027, iso, longWeekends, monthRows, oneDayBridges, weekday } from "./calendar-2027";

describe("2027 calendar", () => {
  it("has the 22 Tamil Nadu holidays on the right weekdays", () => {
    expect(Object.keys(HOLIDAYS_2027)).toHaveLength(22);
    expect(weekday({ y: 2027, m: 0, d: 1 })).toBe(5); // Fri 1 Jan
    expect(weekday({ y: 2027, m: 9, d: 28 })).toBe(4); // Thu 28 Oct, Deepavali
    expect(weekday({ y: 2027, m: 7, d: 15 })).toBe(0); // Sun 15 Aug
  });

  it("finds the long weekends", () => {
    const spans = longWeekends().map((s) => `${iso(s.start)}/${s.days}`);
    expect(spans).toEqual([
      "2027-01-01/3",
      "2027-01-15/3",
      "2027-01-22/3",
      "2027-03-26/3",
      "2027-04-17/3",
      "2027-05-15/3",
      "2027-10-08/3",
    ]);
  });

  it("finds where one day of leave makes a long break", () => {
    expect(oneDayBridges().map((b) => `${iso(b.leave)}/${b.days}`)).toEqual([
      "2027-01-25/5",
      "2027-06-14/4",
      "2027-10-29/4",
    ]);
  });

  it("groups Pongal's three days and flags trip days", () => {
    const jan = monthRows(2027, 0);
    expect(jan[1]).toMatchObject({
      kind: "holiday",
      when: "Fri 15–17",
      names: ["Pongal", "Thiruvalluvar Day", "Uzhavar Thirunal"],
      longWeekend: { days: 3 },
    });
    expect(jan.find((r) => r.kind === "holiday" && r.trip)).toMatchObject({ when: "Tue 26" });
    expect(jan.at(-1)).toMatchObject({ kind: "bridge", when: "Mon 25", days: 5 });
    expect(monthRows(2027, 1)).toEqual([]);
  });
});
