import { describe, expect, it } from "vitest";
import { HOLIDAYS_2027 } from "./calendar-2027";
import { KERALA_HOLIDAYS_2027, ML_MONTHS, ML_STARS, malayalamDay, malayalamSpan } from "./malayalam-2027";

const at = (m: number, d: number) => {
  const x = malayalamDay({ y: 2027, m: m - 1, d });
  return `${ML_MONTHS[x.month]} ${x.date} ${ML_STARS[x.star]}`;
};

describe("Malayalam calendar 2027", () => {
  // Published 2027 Malayalam calendar for Thiruvananthapuram (star at sunrise).
  it("matches the published dates and stars", () => {
    const published: Array<[number, number, string]> = [
      [1, 1, "ധനു 17 ചിത്തിര"],
      [1, 8, "ധനു 24 പൂരാടം"],
      [1, 14, "ധനു 30 ഉത്രട്ടാതി"],
      [1, 15, "മകരം 1 രേവതി"],
      [4, 14, "മീനം 31 പുണർതം"],
      [4, 15, "മേടം 1 പൂയം"],
      [4, 18, "മേടം 4 ഉത്രം"],
      [8, 17, "കർക്കടകം 32 അവിട്ടം"],
      [8, 18, "ചിങ്ങം 1 ചതയം"],
      [8, 20, "ചിങ്ങം 3 പൂരുരുട്ടാതി"],
      [9, 12, "ചിങ്ങം 26 തിരുവോണം"],
      [9, 14, "ചിങ്ങം 28 അവിട്ടം"],
      [9, 18, "കന്നി 1 രേവതി"],
      [12, 16, "വൃശ്ചികം 30 പുണർതം"],
      [12, 17, "ധനു 1 പൂയം"],
      [12, 18, "ധനു 2 മകം"],
    ];
    for (const [m, d, text] of published) expect(at(m, d)).toBe(text);
  });

  it("starts Kollavarsham 1203 on Chingam 1 and spans months in the header", () => {
    expect(malayalamDay({ y: 2027, m: 7, d: 17 }).year).toBe(1202);
    expect(malayalamDay({ y: 2027, m: 7, d: 18 })).toMatchObject({ year: 1203, monthStart: true });
    expect(malayalamSpan(0)).toBe("ധനു – മകരം · കൊല്ലവർഷം 1202");
    expect(malayalamSpan(7)).toBe("കർക്കടകം – ചിങ്ങം · കൊല്ലവർഷം 1202–03");
  });

  it("only marks Kerala days as the same as Tamil Nadu when Tamil Nadu has a holiday that day", () => {
    for (const [date, h] of Object.entries(KERALA_HOLIDAYS_2027))
      if (h.sameAsTn) expect(HOLIDAYS_2027[date]).toBeTruthy();
    expect(KERALA_HOLIDAYS_2027["2027-09-12"]).toMatchObject({ ml: "തിരുവോണം", major: true });
  });
});
