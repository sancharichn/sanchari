/** Rules for product photos uploaded from the organiser's shop form. Shared by the browser and the server. */

export const SHOP_IMAGE_MAX_SIDE = 1400;
export const SHOP_IMAGE_MAX_BYTES = 2_500_000;
export const SHOP_IMAGE_PATH = "/api/shop-images/";
const UPLOAD_ID = /^[a-z0-9]{20,40}$/;

/** The id of an uploaded photo from a product's image link, or null for anything else. */
export function uploadedImageId(imageUrl: string | null | undefined): string | null {
  if (!imageUrl?.startsWith(SHOP_IMAGE_PATH)) return null;
  const id = imageUrl.slice(SHOP_IMAGE_PATH.length);
  return UPLOAD_ID.test(id) ? id : null;
}

/** Recognises JPEG, PNG and WebP from their first bytes, so a renamed file can't pass as a photo. */
export function sniffImageType(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => bytes[i] === b)) return "image/png";
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  )
    return "image/webp";
  return null;
}

/** A product image link must be an uploaded photo, a picture on this site (/covers/…) or a normal web address. */
export function isAllowedImageLink(value: string): boolean {
  if (uploadedImageId(value)) return true;
  if (/^\/[^/\\]/.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}
