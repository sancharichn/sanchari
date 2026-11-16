import "server-only";
import { signFileId } from "@/lib/google";
import { driveFileIdFromUrl } from "@/lib/image-links";

/**
 * What a product's <img> should load. Drive share links point at a Drive web page, not a picture,
 * so they go through the site's signed Drive proxy. The file must be in the Shop folder (shared
 * with the site) or shared as "Anyone with the link".
 */
export function shopImageSrc(imageUrl: string | null): string | null {
  if (!imageUrl) return null;
  const driveId = driveFileIdFromUrl(imageUrl);
  if (driveId) return `/api/gallery/${driveId}?w=960&sig=${signFileId(driveId)}`;
  return imageUrl;
}
