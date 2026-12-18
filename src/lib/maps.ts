/*
 * Google Maps locations on planner proposals: a member pastes the link Google Maps gives them
 * ("Share" → "Copy link") or taps "Use where I am", and the proposal shows the spot on a map.
 */

const HOSTS = /^(?:www\.)?(?:google\.(?:com|co\.in|[a-z]{2,3}(?:\.[a-z]{2})?)|maps\.google\.(?:com|co\.in)|maps\.app\.goo\.gl|goo\.gl)$/i;

/** The link as a clean https URL when it's a Google Maps link; null otherwise. */
export function cleanMapsUrl(raw: string): string | null {
  const text = raw.trim();
  if (!text) return null;
  // Share sheets often paste "Place name https://maps.app.goo.gl/…": keep just the link.
  const found = text.match(/https?:\/\/\S+/)?.[0] ?? text;
  let url: URL;
  try {
    url = new URL(found.startsWith("http") ? found : `https://${found}`);
  } catch {
    return null;
  }
  if (!HOSTS.test(url.hostname)) return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const isMaps = host === "maps.app.goo.gl" || host.startsWith("maps.google.") || (host === "goo.gl" && url.pathname.startsWith("/maps")) || (host.startsWith("google.") && url.pathname.startsWith("/maps"));
  if (!isMaps) return null;
  url.protocol = "https:";
  return url.toString().slice(0, 600);
}

/** True for a short share link that has to be followed to find the spot. */
export function isShortMapsUrl(url: string) {
  return /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//i.test(url);
}

const coord = (lat: number, lng: number) => (Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? `${lat.toFixed(6)},${lng.toFixed(6)}` : null);

/** What to show on the map for a full Google Maps link: "lat,lng" or a place name. */
export function mapQueryFromUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const s = decodeURIComponent(url.href);
  // A dropped pin or chosen place: !3d<lat>!4d<lng> is the place itself, @lat,lng only the view.
  const pin = s.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (pin) return coord(Number(pin[1]), Number(pin[2]));
  for (const key of ["q", "query", "ll", "destination", "daddr"]) {
    const v = url.searchParams.get(key)?.trim();
    if (!v) continue;
    const ll = v.match(/^(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)$/);
    if (ll) return coord(Number(ll[1]), Number(ll[2]));
    return v.replace(/\+/g, " ").slice(0, 200);
  }
  const place = url.pathname.match(/\/maps\/place\/([^/]+)/);
  if (place) return decodeURIComponent(place[1]).replace(/\+/g, " ").slice(0, 200);
  const at = s.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (at) return coord(Number(at[1]), Number(at[2]));
  return null;
}

/** A Google Maps link for a spot, for "Use where I am". */
export function mapsUrlForCoords(lat: number, lng: number) {
  return `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

/** Google's search page for a place, to find it and copy its link. */
export function mapsSearchUrl(place: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
}

/** The embeddable map for a spot (no API key needed). */
export function mapsEmbedSrc(query: string) {
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=12&output=embed`;
}
