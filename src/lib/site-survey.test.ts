import { describe, expect, it } from "vitest";
import { siteSurveySchema } from "./site-survey";

describe("siteSurveySchema", () => {
  const base = { wants: ["find-trips"], wantsOther: "", channels: ["whatsapp", "website"], tripMustShow: "", problems: "", ease: "4" };

  it("accepts a short answer and tidies blanks", () => {
    const v = siteSurveySchema.parse(base);
    expect(v.ease).toBe(4);
    expect(v.problems).toBeNull();
  });

  it("asks for at least one thing they want, ticked or written", () => {
    expect(siteSurveySchema.safeParse({ ...base, wants: [] }).error?.issues[0].path).toEqual(["wants"]);
    expect(siteSurveySchema.safeParse({ ...base, wants: [], wantsOther: "Find trek buddies" }).success).toBe(true);
  });

  it("rejects options that don't exist", () => {
    expect(siteSurveySchema.safeParse({ ...base, channels: ["fax"] }).success).toBe(false);
    expect(siteSurveySchema.safeParse({ ...base, ease: "" }).data?.ease).toBeNull();
  });
});
