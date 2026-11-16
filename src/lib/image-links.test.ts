import { describe, expect, it } from "vitest";
import { driveFileIdFromUrl } from "./image-links";

const id = "1AbCdEfGhIjKlMnOpQrStUvWxYz012345";

describe("driveFileIdFromUrl", () => {
  it("reads the usual Drive share links", () => {
    for (const link of [
      `https://drive.google.com/file/d/${id}/view?usp=sharing`,
      `https://drive.google.com/file/d/${id}/view?usp=drive_link`,
      `https://drive.google.com/open?id=${id}`,
      `https://drive.google.com/uc?export=view&id=${id}`,
      `https://drive.usercontent.google.com/download?id=${id}&export=view`,
      `https://lh3.googleusercontent.com/d/${id}=w1000`,
      `  https://drive.google.com/file/d/${id}  `,
    ]) {
      expect(driveFileIdFromUrl(link)).toBe(id);
    }
  });

  it("leaves other links alone", () => {
    expect(driveFileIdFromUrl("https://example.com/shirt.jpg")).toBeNull();
    expect(driveFileIdFromUrl("https://drive.google.com/drive/folders/")).toBeNull();
    expect(driveFileIdFromUrl("not a url")).toBeNull();
    expect(driveFileIdFromUrl("")).toBeNull();
  });
});
