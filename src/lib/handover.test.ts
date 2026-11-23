import { describe, expect, it } from "vitest";
import { handoverSchema } from "./handover";

describe("handoverSchema", () => {
  const base = {
    fromId: "a",
    toId: "b",
    amount: "2500",
    method: "UPI",
    reference: "",
    note: "",
    paidDate: "2026-11-23",
  };
  it("accepts a payback and tidies blanks", () => {
    const v = handoverSchema.parse(base);
    expect(v.reference).toBeNull();
  });
  it("needs two different people and a positive amount", () => {
    expect(handoverSchema.safeParse({ ...base, toId: "a" }).error?.issues[0].path).toEqual(["toId"]);
    expect(handoverSchema.safeParse({ ...base, amount: "0" }).success).toBe(false);
  });
});
