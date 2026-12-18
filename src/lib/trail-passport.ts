import type { TripKind } from "@prisma/client";

/*
 * A member's trail passport: a stamp for every trip they travelled on, the places on a map, and
 * badges that grow with them. Places are found by name in a small list of South Indian (and a
 * few farther) destinations; a trip made from a planner proposal can also carry the proposal's
 * Google Maps spot.
 */

export const CHENNAI = { lat: 13.0827, lng: 80.2707 };

// Approximate centres, good enough for a hand-drawn style map and "as the crow flies" distances.
const PLACES: Array<[string, number, number]> = [
  ["jawadhu", 12.58, 78.88], ["javadhu", 12.58, 78.88], ["yelagiri", 12.58, 78.64], ["yercaud", 11.78, 78.21], ["kolli", 11.25, 78.35],
  ["kodaikanal", 10.24, 77.49], ["ooty", 11.41, 76.7], ["udhagamandalam", 11.41, 76.7], ["coonoor", 11.35, 76.8], ["munnar", 10.09, 77.06],
  ["kolukkumalai", 10.07, 77.22], ["valparai", 10.33, 76.95], ["topslip", 10.43, 76.83], ["masinagudi", 11.57, 76.64], ["mudumalai", 11.57, 76.53],
  ["wayanad", 11.69, 76.13], ["coorg", 12.34, 75.81], ["kodagu", 12.34, 75.81], ["chikmagalur", 13.32, 75.77], ["chikkamagaluru", 13.32, 75.77],
  ["hampi", 15.34, 76.46], ["gokarna", 14.55, 74.32], ["mysore", 12.3, 76.64], ["mysuru", 12.3, 76.64], ["bangalore", 12.97, 77.59], ["bengaluru", 12.97, 77.59],
  ["nandi hills", 13.37, 77.68], ["pondicherry", 11.94, 79.81], ["puducherry", 11.94, 79.81], ["auroville", 12.0, 79.81], ["mahabalipuram", 12.62, 80.19],
  ["mamallapuram", 12.62, 80.19], ["pulicat", 13.42, 80.32], ["vedanthangal", 12.55, 79.86], ["tada", 13.6, 79.9], ["ubbalamadugu", 13.6, 79.83],
  ["nagalapuram", 13.39, 79.79], ["talakona", 13.81, 79.21], ["tirupati", 13.63, 79.42], ["horsley", 13.65, 78.4], ["gingee", 12.25, 79.42],
  ["tiruvannamalai", 12.23, 79.07], ["thanjavur", 10.79, 79.14], ["madurai", 9.93, 78.12], ["rameswaram", 9.29, 79.31], ["dhanushkodi", 9.17, 79.42],
  ["kanyakumari", 8.08, 77.54], ["courtallam", 8.93, 77.27], ["meghamalai", 9.68, 77.39], ["thekkady", 9.6, 77.16], ["vagamon", 9.69, 76.9],
  ["alleppey", 9.5, 76.34], ["alappuzha", 9.5, 76.34], ["kochi", 9.93, 76.27], ["cochin", 9.93, 76.27], ["athirappilly", 10.29, 76.57],
  ["varkala", 8.73, 76.71], ["ponmudi", 8.76, 77.12], ["agasthyarkoodam", 8.62, 77.25], ["chembra", 11.55, 76.09], ["kudremukh", 13.13, 75.27],
  ["goa", 15.3, 74.12], ["hyderabad", 17.39, 78.49], ["araku", 18.33, 82.87], ["gandikota", 14.81, 78.29], ["lambasingi", 17.83, 82.49],
  ["sri lanka", 7.29, 80.63], ["kandy", 7.29, 80.63], ["sigiriya", 7.96, 80.76], ["ella", 6.87, 81.05], ["colombo", 6.93, 79.86],
  ["nepal", 27.72, 85.32], ["kathmandu", 27.72, 85.32], ["bhutan", 27.47, 89.64], ["thailand", 13.76, 100.5], ["vietnam", 21.03, 105.85],
  ["ladakh", 34.15, 77.58], ["leh", 34.15, 77.58], ["spiti", 32.25, 78.03], ["meghalaya", 25.57, 91.88], ["andaman", 11.62, 92.73],
  ["chennai", 13.08, 80.27], ["guindy", 13.01, 80.22], ["besant nagar", 13.0, 80.27], ["marina", 13.05, 80.28], ["ecr", 12.8, 80.24],
];

/** Where a trip was, from its location text (or a "lat,lng" from a planner map link). */
export function placeCoords(location: string, mapQuery?: string | null): { lat: number; lng: number } | null {
  const ll = mapQuery?.match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/);
  if (ll) return { lat: Number(ll[1]), lng: Number(ll[2]) };
  const text = location.toLowerCase();
  // The place named first wins ("Jawadhu Hills, Tiruvannamalai" is Jawadhu); then the longer name.
  const hit = PLACES.map((p) => ({ p, at: text.indexOf(p[0]) }))
    .filter((m) => m.at >= 0)
    .sort((a, b) => a.at - b.at || b.p[0].length - a.p[0].length)[0]?.p;
  return hit ? { lat: hit[1], lng: hit[2] } : null;
}

/** Straight-line distance in kilometres. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export type Stamp = {
  tripId: string;
  title: string;
  location: string;
  kind: TripKind;
  startDate: Date;
  endDate: Date;
  href: string;
  coords: { lat: number; lng: number } | null;
};

export type Badge = { id: string; label: string; detail: string; earned: boolean; progress?: string };

/** The badges a member has earned (and those still ahead), from their stamps. */
export function trailBadges(stamps: Stamp[]): Badge[] {
  const n = stamps.length;
  const kinds = (k: TripKind) => stamps.filter((s) => s.kind === k).length;
  const monsoon = stamps.some((s) => [5, 6, 7, 8].includes(s.startDate.getUTCMonth()));
  const far = Math.max(0, ...stamps.map((s) => (s.coords ? distanceKm(CHENNAI, s.coords) : 0)));
  const places = new Set(stamps.map((s) => s.location.split(",")[0].trim().toLowerCase())).size;
  return [
    { id: "first", label: "First trail", detail: "Your first trip with Sanchari", earned: n >= 1 },
    { id: "five", label: "Five trails", detail: "Five trips together", earned: n >= 5, progress: n < 5 ? `${n} of 5` : undefined },
    { id: "ten", label: "Trail veteran", detail: "Ten trips together", earned: n >= 10, progress: n < 10 ? `${n} of 10` : undefined },
    { id: "trek", label: "Summit seeker", detail: "Went on a trek", earned: kinds("TREK") >= 1 },
    { id: "stay", label: "Under the stars", detail: "A stay-back or night trip", earned: kinds("STAY_BACK") >= 1 },
    { id: "abroad", label: "Stamped abroad", detail: "An international trip", earned: kinds("INTERNATIONAL") >= 1 },
    { id: "meetups", label: "Familiar face", detail: "Three meetups", earned: kinds("MEETUP") >= 3, progress: kinds("MEETUP") < 3 ? `${kinds("MEETUP")} of 3` : undefined },
    { id: "monsoon", label: "Monsoon soul", detail: "Travelled between June and September", earned: monsoon },
    { id: "far", label: "Far roads", detail: "A place over 400 km from Chennai", earned: far >= 400 },
    { id: "places", label: "Explorer", detail: "Five different places", earned: places >= 5, progress: places < 5 ? `${places} of 5` : undefined },
  ];
}

/** Headline numbers for the passport. */
export function trailStats(stamps: Stamp[]) {
  const days = stamps.reduce((sum, s) => sum + Math.max(1, Math.round((s.endDate.getTime() - s.startDate.getTime()) / 86_400_000) + 1), 0);
  const km = stamps.reduce((sum, s) => sum + (s.coords ? distanceKm(CHENNAI, s.coords) * 2 : 0), 0);
  const places = new Set(stamps.map((s) => s.location.split(",")[0].trim().toLowerCase())).size;
  return { trips: stamps.length, days, km: Math.round(km / 10) * 10, places };
}

/** Projects places onto a box around them (and Chennai), for the passport map. */
export function projectPlaces(points: Array<{ lat: number; lng: number }>, width: number, height: number, pad = 40) {
  const all = [CHENNAI, ...points];
  const lats = all.map((p) => p.lat), lngs = all.map((p) => p.lng);
  let minLat = Math.min(...lats), maxLat = Math.max(...lats), minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  // Never zoom in tighter than about 3 degrees, so nearby trips still spread out sensibly.
  const span = Math.max(3, maxLat - minLat, (maxLng - minLng) * (height / width));
  const cLat = (minLat + maxLat) / 2, cLng = (minLng + maxLng) / 2;
  minLat = cLat - span / 2; maxLat = cLat + span / 2;
  const lngSpan = span * (width / height);
  minLng = cLng - lngSpan / 2; maxLng = cLng + lngSpan / 2;
  return (p: { lat: number; lng: number }) => ({
    x: pad + ((p.lng - minLng) / (maxLng - minLng)) * (width - pad * 2),
    y: pad + ((maxLat - p.lat) / (maxLat - minLat)) * (height - pad * 2),
  });
}
