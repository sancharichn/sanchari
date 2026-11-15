import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

describe("unsubscribe links", () => {
  beforeAll(() => {
    process.env.NEXTAUTH_SECRET = "test-secret-test-secret-test-secret";
  });

  it("only accepts the token made for that member", async () => {
    const { unsubscribeToken, unsubscribeUrl, verifyUnsubscribeToken } = await import("./site-news");
    const token = unsubscribeToken("user-a");
    expect(verifyUnsubscribeToken("user-a", token)).toBe(true);
    expect(verifyUnsubscribeToken("user-b", token)).toBe(false);
    expect(verifyUnsubscribeToken("user-a", token.slice(0, -2) + "xx")).toBe(false);
    expect(verifyUnsubscribeToken("user-a", "")).toBe(false);
    expect(unsubscribeUrl("https://example.org/", "user-a")).toBe(`https://example.org/unsubscribe?u=user-a&t=${token}`);
  });
});
