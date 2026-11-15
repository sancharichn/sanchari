import { describe, expect, it } from "vitest";
import { ANNOUNCEMENT_LINKS, ANNOUNCEMENT_TEMPLATES, BUTTON_LABEL, announcementSchema } from "./announcements";

const campaignId = "6f1c2b8e-3d4a-4b5c-9d6e-7f8a9b0c1d2e";

describe("announcementSchema", () => {
  it("accepts every ready-made template", () => {
    for (const [key, t] of Object.entries(ANNOUNCEMENT_TEMPLATES)) {
      if (key === "blank") continue;
      expect(
        announcementSchema.safeParse({ campaignId, subject: t.subject, body: t.body, linkPath: t.linkPath }).success,
      ).toBe(true);
    }
  });

  it("only links to pages on the site that we list", () => {
    expect(
      announcementSchema.safeParse({
        campaignId,
        subject: "Hello",
        body: "x".repeat(30),
        linkPath: "https://evil.example",
      }).success,
    ).toBe(false);
  });

  it("has a button label for every link", () => {
    for (const l of ANNOUNCEMENT_LINKS) if (l.path) expect(BUTTON_LABEL[l.path]).toBeTruthy();
  });
});
