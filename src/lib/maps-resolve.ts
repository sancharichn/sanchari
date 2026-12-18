import "server-only";
import { cleanMapsUrl, isShortMapsUrl, mapQueryFromUrl } from "@/lib/maps";

/**
 * Checks a pasted Google Maps link and works out the spot it points to. Short share links
 * (maps.app.goo.gl) are followed, a few hops at most, only while they stay on Google.
 * Returns null for a link that isn't Google Maps; the query is null when the spot can't be read.
 */
export async function resolveMapsLink(raw: string): Promise<{ url: string; query: string | null } | null> {
  const url = cleanMapsUrl(raw);
  if (!url) return null;
  if (!isShortMapsUrl(url)) return { url, query: mapQueryFromUrl(url) };
  let next = url;
  try {
    for (let hop = 0; hop < 4; hop++) {
      const res = await fetch(next, { redirect: "manual", signal: AbortSignal.timeout(4000), headers: { "User-Agent": "Mozilla/5.0 (Sanchari planner)" } });
      const location = res.headers.get("location");
      if (!location) break;
      const target = new URL(location, next);
      if (!/(^|\.)(google\.[a-z.]+|goo\.gl)$/i.test(target.hostname)) break;
      next = target.toString();
      const query = mapQueryFromUrl(next);
      if (query && !isShortMapsUrl(next)) return { url, query };
    }
  } catch {
    // Google didn't answer in time: keep the link; the map falls back to the place name.
  }
  return { url, query: null };
}
