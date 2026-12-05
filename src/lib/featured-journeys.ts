/**
 * Journeys that have their own hand-made page instead of a trip record (interest is open, but
 * there are no dates or seats yet). Listed with the upcoming trips everywhere the site counts them.
 */
export type JourneyTeaser = {
  id: string;
  title: string;
  location: string;
  dates: string;
  kind: "INTERNATIONAL";
  images: string[];
  href: string;
};

export const FEATURED_JOURNEYS: JourneyTeaser[] = [
  {
    id: "sri-lanka-2027-teaser",
    title: "International Trip to Sri Lanka 2027",
    location: "Sigiriya · Kandy · Ella · Southern coast",
    dates: "2027 · dates soon",
    kind: "INTERNATIONAL",
    href: "/trips/international-trip-to-sri-lanka-2027",
    images: [
      "https://images.unsplash.com/photo-1711797750174-c3750dd9d7c9?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1612862862126-865765df2ded?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1705365256815-d3ed208fdc9f?auto=format&fit=crop&w=1200&q=85",
    ],
  },
];
