/*
 * The days Sanchari posts a greeting for on Instagram, with the standard words for each.
 * Dates are for the calendar year; Onam (Thiruvonam) and Vishu follow the Kerala holiday list.
 */

export type PosterMotif = "pookalam" | "tricolour" | "lamp" | "star" | "crescent" | "kolam" | "leaf" | "sun";

export type Occasion = {
  id: string;
  /** Month counts from 1. */
  month: number;
  day: number;
  name: string;
  /** The big line on the poster. */
  headline: string;
  /** An optional greeting in Malayalam or Tamil under the headline. */
  native?: { text: string; script: "ml" | "ta" };
  /** The short line under it. */
  line: string;
  motif: PosterMotif;
  /** Accent colour for the motif and kicker. */
  accent: string;
  tags: string[];
};

export const OCCASIONS: Occasion[] = [
  { id: "new-year", month: 1, day: 1, name: "New Year's Day", headline: "Happy New Year", line: "New roads, old friends. Here's to the trails of 2027.", motif: "star", accent: "#f2c96a", tags: ["HappyNewYear", "NewYear2027"] },
  { id: "pongal", month: 1, day: 15, name: "Pongal", headline: "Happy Pongal", native: { text: "இனிய பொங்கல் நல்வாழ்த்துகள்", script: "ta" }, line: "May the harvest be sweet and the pot overflow.", motif: "kolam", accent: "#f2a33a", tags: ["Pongal", "HappyPongal", "HarvestFestival"] },
  { id: "republic-day", month: 1, day: 26, name: "Republic Day", headline: "Happy Republic Day", line: "One country, a thousand trails. Proud to travel it together.", motif: "tricolour", accent: "#ff9933", tags: ["RepublicDay", "IncredibleIndia"] },
  { id: "womens-day", month: 3, day: 8, name: "Women's Day", headline: "Happy Women's Day", line: "To the women who lead our treks, plan our trips and light up every trail.", motif: "leaf", accent: "#d9a6ff", tags: ["WomensDay", "WomenWhoTravel"] },
  { id: "ramzan", month: 3, day: 10, name: "Ramzan (Eid al-Fitr)", headline: "Eid Mubarak", line: "Wishing you peace, joy and a table full of loved ones.", motif: "crescent", accent: "#5fd6c8", tags: ["EidMubarak", "EidAlFitr"] },
  { id: "easter", month: 3, day: 28, name: "Easter", headline: "Happy Easter", line: "Hope, renewal and fresh beginnings. Have a blessed Easter.", motif: "sun", accent: "#f6d36b", tags: ["HappyEaster", "Easter2027"] },
  { id: "tamil-new-year", month: 4, day: 14, name: "Tamil New Year", headline: "Happy Tamil New Year", native: { text: "இனிய தமிழ்ப் புத்தாண்டு நல்வாழ்த்துகள்", script: "ta" }, line: "A new year, new journeys and many happy returns to the road.", motif: "kolam", accent: "#f2a33a", tags: ["TamilNewYear", "Puthandu"] },
  { id: "vishu", month: 4, day: 15, name: "Vishu", headline: "Happy Vishu", native: { text: "വിഷു ആശംസകൾ", script: "ml" }, line: "May your Vishukkani be golden and the year ahead abundant.", motif: "pookalam", accent: "#f5c518", tags: ["Vishu", "HappyVishu", "Kerala"] },
  { id: "bakrid", month: 5, day: 17, name: "Bakrid (Eid al-Adha)", headline: "Eid Mubarak", line: "May the spirit of sharing fill your home with happiness.", motif: "crescent", accent: "#5fd6c8", tags: ["EidMubarak", "Bakrid", "EidAlAdha"] },
  { id: "environment-day", month: 6, day: 5, name: "World Environment Day", headline: "Travel light, tread gently", line: "World Environment Day. Leave every trail better than you found it.", motif: "leaf", accent: "#7ed38a", tags: ["WorldEnvironmentDay", "LeaveNoTrace", "TravelWithNature"] },
  { id: "independence-day", month: 8, day: 15, name: "Independence Day", headline: "Happy Independence Day", line: "Free to roam, from the hills to the coast. Jai Hind!", motif: "tricolour", accent: "#ff9933", tags: ["IndependenceDay", "JaiHind"] },
  { id: "onam", month: 9, day: 12, name: "Onam (Thiruvonam)", headline: "Happy Onam", native: { text: "ഓണാശംസകൾ", script: "ml" }, line: "Pookkalam, sadya and the people we love. A happy Onam from the Sanchari family.", motif: "pookalam", accent: "#f5c518", tags: ["Onam", "HappyOnam", "Onam2027", "Kerala"] },
  { id: "tourism-day", month: 9, day: 27, name: "World Tourism Day", headline: "Go see the world", line: "World Tourism Day. Our favourite day of the year to plan the next trip.", motif: "sun", accent: "#5fd6c8", tags: ["WorldTourismDay", "TravelCommunity"] },
  { id: "gandhi-jayanthi", month: 10, day: 2, name: "Gandhi Jayanthi", headline: "Gandhi Jayanthi", line: "Truth, kindness and a simple life. Remembering Bapu today.", motif: "tricolour", accent: "#f2f0e6", tags: ["GandhiJayanti", "MahatmaGandhi"] },
  { id: "ayutha-pooja", month: 10, day: 8, name: "Ayutha Pooja", headline: "Happy Ayutha Pooja", native: { text: "ஆயுத பூஜை நல்வாழ்த்துகள்", script: "ta" }, line: "Blessings for every tool, every vehicle and every journey ahead.", motif: "lamp", accent: "#f2a33a", tags: ["AyuthaPooja", "Navratri"] },
  { id: "deepavali", month: 10, day: 28, name: "Deepavali", headline: "Happy Deepavali", line: "May a thousand lamps light your way home.", motif: "lamp", accent: "#f2c96a", tags: ["HappyDiwali", "Deepavali", "FestivalOfLights"] },
  { id: "kerala-piravi", month: 11, day: 1, name: "Kerala Piravi", headline: "Happy Kerala Piravi", native: { text: "കേരളപ്പിറവി ആശംസകൾ", script: "ml" }, line: "God's own country, our own people. Happy birthday, Kerala.", motif: "leaf", accent: "#7ed38a", tags: ["KeralaPiravi", "Kerala", "GodsOwnCountry"] },
  { id: "childrens-day", month: 11, day: 14, name: "Children's Day", headline: "Happy Children's Day", line: "To our littlest travellers: keep wondering, keep exploring.", motif: "sun", accent: "#f6d36b", tags: ["ChildrensDay", "FamilyTravel"] },
  { id: "christmas", month: 12, day: 25, name: "Christmas", headline: "Merry Christmas", line: "Peace, joy and warm company this season. From all of us on the trail.", motif: "star", accent: "#e8603f", tags: ["MerryChristmas", "Christmas2027"] },
];

export const POSTER_FORMATS = {
  feed: { label: "Feed post (4:5)", w: 1080, h: 1350 },
  story: { label: "Story (9:16)", w: 1080, h: 1920 },
} as const;
export type PosterFormat = keyof typeof POSTER_FORMATS;

/** Days from today (in India) until an occasion in the given year; negative once it has passed. */
export function daysUntil(o: Pick<Occasion, "month" | "day">, today: { year: number; month: number; day: number }, year: number) {
  return Math.round((Date.UTC(year, o.month - 1, o.day) - Date.UTC(today.year, today.month - 1, today.day)) / 86_400_000);
}

/** The year's occasions, the coming ones first and those already past at the end. */
export function upcomingOccasions(today: { year: number; month: number; day: number }, year: number) {
  return OCCASIONS.map((o) => ({ ...o, daysUntil: daysUntil(o, today, year) })).sort((a, b) => (a.daysUntil < 0 ? 1 : 0) - (b.daysUntil < 0 ? 1 : 0) || a.daysUntil - b.daysUntil);
}

/** The Instagram caption: greeting, line, and the group's tags. */
export function posterCaption(o: Occasion, headline = o.headline, line = o.line) {
  const native = o.native ? `\n${o.native.text}` : "";
  const tags = [...o.tags, "SanchariChennai", "TravelWithNature", "ChennaiTravelCommunity"].map((t) => `#${t}`).join(" ");
  return `${headline} 🌿${native}\n\n${line}\n\nFrom all of us at Sanchari Chennai.\n\n${tags}`;
}
