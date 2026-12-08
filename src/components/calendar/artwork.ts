"use client";

import { applyArt, type ArtStyle } from "@/lib/art-styles";

const MAX_SIDE = 1600; // sharp on a phone wallpaper and an A4 print, quick to work out
const cache = new Map<string, Promise<string>>();

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image"));
    img.src = src;
  });
}

/** The photo redrawn in an art style, as a blob: URL (the same photo for "original"). Results are cached. */
export function artwork(src: string, style: ArtStyle): Promise<string> {
  if (style === "original") return Promise.resolve(src);
  const key = `${style}|${src}`;
  if (!cache.has(key))
    cache.set(
      key,
      (async () => {
        const img = await loadImage(src);
        const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) throw new Error("canvas");
        ctx.drawImage(img, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h);
        // Let the page paint the "working on it" state before the heavy loop.
        await new Promise((r) => setTimeout(r, 0));
        data.data.set(applyArt(style, data.data, w, h));
        ctx.putImageData(data, 0, 0);
        const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.9));
        if (!blob) throw new Error("encode");
        return URL.createObjectURL(blob);
      })().catch((error) => {
        cache.delete(key);
        throw error;
      }),
    );
  return cache.get(key)!;
}
