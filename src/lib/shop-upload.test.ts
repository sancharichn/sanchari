import { describe, expect, it } from "vitest";
import { isAllowedImageLink, sniffImageType, uploadedImageId } from "./shop-upload";

describe("shop uploads", () => {
  it("recognises uploaded photo links", () => {
    expect(uploadedImageId("/api/shop-images/clx1abcdefghijklmnopqrst")).toBe("clx1abcdefghijklmnopqrst");
    expect(uploadedImageId("/api/shop-images/../secret")).toBeNull();
    expect(uploadedImageId("https://example.com/a.jpg")).toBeNull();
  });

  it("checks the file's real type", () => {
    expect(sniffImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(sniffImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(sniffImageType(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 "))).toBe("image/webp");
    expect(sniffImageType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });

  it("only accepts web links or uploads", () => {
    expect(isAllowedImageLink("https://drive.google.com/file/d/abc/view")).toBe(true);
    expect(isAllowedImageLink("javascript:alert(1)")).toBe(false);
    expect(isAllowedImageLink("/covers/jawadhu-hills-camp.jpg")).toBe(true);
    expect(isAllowedImageLink("//evil.example/a.jpg")).toBe(false);
    expect(isAllowedImageLink("/api/shop-images/clx1abcdefghijklmnopqrst")).toBe(true);
  });
});
