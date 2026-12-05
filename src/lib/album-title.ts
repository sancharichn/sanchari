const MONTHS: Record<string, string> = {
  jan: "Jan", january: "Jan", feb: "Feb", february: "Feb", mar: "Mar", march: "Mar", apr: "Apr", april: "Apr",
  may: "May", jun: "Jun", june: "Jun", jul: "Jul", july: "Jul", aug: "Aug", august: "Aug", sep: "Sep", sept: "Sep",
  september: "Sep", oct: "Oct", october: "Oct", nov: "Nov", november: "Nov", dec: "Dec", december: "Dec",
};

/**
 * A Drive folder name as a title people can read: "Meetup@Bessy_oct_2026" → "Meetup at Bessy · Oct 2026",
 * "Best_moments" → "Best moments", "Nilavu 2k26" → "Nilavu 2K26". Names that already read well stay as they are.
 */
export function albumTitle(folderName: string): string {
  const words = folderName
    .replace(/@/g, " at ")
    .split(/[\s_\-.]+/)
    .filter(Boolean);
  let month = "";
  let year = "";
  const rest: string[] = [];
  for (const word of words) {
    const lower = word.toLowerCase();
    if (!month && MONTHS[lower] && rest.length) month = MONTHS[lower];
    else if (!year && /^(19|20)\d\d$/.test(word) && rest.length) year = word;
    else if (/^\d+k\d+$/i.test(word)) rest.push(word.toUpperCase());
    else rest.push(word);
  }
  if (!rest.length) return folderName.trim();
  rest[0] = rest[0].charAt(0).toUpperCase() + rest[0].slice(1);
  const when = [month, year].filter(Boolean).join(" ");
  return when ? `${rest.join(" ")} · ${when}` : rest.join(" ");
}
