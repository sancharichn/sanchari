import { describe, expect, it } from "vitest";
import { placeKey, plannerYear, proposalSchema, whenLabel } from "./planner";

describe("placeKey", () => {
  it("treats spelling variants of the same place as one", () => {
    expect(placeKey("  Ooty ")).toBe(placeKey("ooty"));
    expect(placeKey("Kolli-Hills")).toBe(placeKey("kolli hills"));
    expect(placeKey("Munnar")).not.toBe(placeKey("Vagamon"));
  });
});

describe("plannerYear", () => {
  it("opens on the coming year", () => {
    expect(plannerYear(new Date("2026-11-14T10:00:00Z"))).toBe(2027);
  });
});

describe("proposalSchema", () => {
  const base = { year: 2027, placeId: "p1", kind: "STAY_BACK", month: "3", startDate: "", endDate: "", note: "" };

  it("accepts a month-only proposal", () => {
    const v = proposalSchema.parse(base);
    expect(v.month).toBe(3);
    expect(v.startDate).toBeNull();
    expect(v.note).toBeNull();
  });

  it("keeps dates inside the chosen month and the right way round", () => {
    const wrongMonth = proposalSchema.safeParse({ ...base, startDate: "2027-04-02" });
    expect(wrongMonth.error?.issues[0].path).toEqual(["startDate"]);
    const backwards = proposalSchema.safeParse({ ...base, startDate: "2027-03-10", endDate: "2027-03-08" });
    expect(backwards.error?.issues[0].path).toEqual(["endDate"]);
    expect(proposalSchema.safeParse({ ...base, startDate: "2027-03-28", endDate: "2027-04-02" }).success).toBe(true);
  });

  it("needs a place, a type and a month", () => {
    const r = proposalSchema.safeParse({ ...base, placeId: "", kind: "", month: "" });
    expect(r.error?.issues.map((i) => i.path[0])).toEqual(expect.arrayContaining(["placeId", "kind", "month"]));
  });
});

describe("whenLabel", () => {
  it("reads naturally", () => {
    expect(whenLabel({ year: 2027, month: 11, start: null, end: null })).toBe("Any time in November");
    expect(whenLabel({ year: 2027, month: 3, start: "2027-03-13", end: "2027-03-14" })).toBe("13–14 Mar");
    expect(whenLabel({ year: 2027, month: 3, start: "2027-03-30", end: "2027-04-02" })).toBe("30 Mar–2 Apr");
  });
});
