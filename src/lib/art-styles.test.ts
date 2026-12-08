import { describe, expect, it } from "vitest";
import { ART_STYLES, applyArt, blurChannel, duotone, posterize, sketch } from "./art-styles";

const solid = (w: number, h: number, rgb: [number, number, number]) => {
  const px = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < px.length; i += 4) px.set([...rgb, 255], i);
  return px;
};

describe("art styles", () => {
  it("posterizes to the given levels", () => {
    const out = posterize(new Uint8ClampedArray([10, 120, 250, 255]), 3);
    expect(Array.from(out.slice(0, 3))).toEqual([0, 128, 255]);
  });

  it("blurs without changing a flat image or its size", () => {
    const flat = new Float32Array(30 * 20).fill(90);
    const out = blurChannel(flat, 30, 20, 3);
    expect(out).toHaveLength(600);
    expect(Math.max(...out) - Math.min(...out)).toBeLessThan(0.001);
  });

  it("turns a flat area white in a pencil sketch (no edges, no lines)", () => {
    const out = sketch(solid(40, 40, [120, 140, 90]), 40, 40);
    expect(out[20 * 40 * 4 + 80]).toBeGreaterThan(240);
  });

  it("maps black and white to Sanchari's two duotone colours", () => {
    const out = duotone(new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255]));
    expect(Array.from(out.slice(0, 3))).toEqual([12, 52, 51]);
    expect(Array.from(out.slice(4, 7))).toEqual([246, 214, 128]);
  });

  it("runs every style on a small image and keeps it opaque", () => {
    const px = solid(24, 24, [200, 60, 40]);
    for (let i = 0; i < px.length; i += 37) px[i] = (i * 13) % 255;
    for (let i = 3; i < px.length; i += 4) px[i] = 255;
    for (const { value } of ART_STYLES) {
      const out = applyArt(value, px, 24, 24);
      expect(out).toHaveLength(px.length);
      expect(out[3]).toBe(255);
    }
  });
});
