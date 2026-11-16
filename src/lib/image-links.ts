/**
 * Pulls the file id out of the ways people copy a Google Drive image link:
 * "Share > Copy link" (file/d/<id>/view), open?id=, uc?id=, download links and lh3 links.
 */
const DRIVE_ID = /^[A-Za-z0-9_-]{10,200}$/;

export function driveFileIdFromUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  let id: string | null = null;
  if (host === "drive.google.com" || host === "docs.google.com") {
    id = url.pathname.match(/\/(?:file\/)?d\/([^/]+)/)?.[1] ?? url.searchParams.get("id");
  } else if (host === "drive.usercontent.google.com") {
    id = url.searchParams.get("id");
  } else if (host === "lh3.googleusercontent.com") {
    id = url.pathname.match(/^\/d\/([^/=]+)/)?.[1] ?? null;
  }
  return id && DRIVE_ID.test(id) ? id : null;
}
