"use server";

import { done, fail, type ActionResult } from "@/lib/action-result";
import { OCCASIONS } from "@/lib/holiday-posters";
import { instagramPublishingConfigured, publishInstagramImage } from "@/lib/instagram-publish";
import { prisma } from "@/lib/prisma";
import { getAdmin } from "@/lib/session";

const MAX_BYTES = 8 * 1024 * 1024;

/** Saves a feed poster made in the studio and publishes it to the group's Instagram. */
export async function publishHolidayPoster(input: { occasionId: string; jpeg: string; caption: string }): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return fail("You don't have access to that.");
  if (!instagramPublishingConfigured()) return fail("Instagram isn't connected yet. Download the poster and post it from the app.");
  const occasion = OCCASIONS.find((o) => o.id === input?.occasionId);
  const caption = String(input?.caption ?? "").trim();
  if (!occasion) return fail("Pick a day from the list.");
  if (caption.length < 10 || caption.length > 2200) return fail("Captions need 10 to 2,200 characters.");
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(input?.jpeg ?? ""));
  if (!match) return fail("The poster image didn't come through. Try again.");
  const bytes = Buffer.from(match[1], "base64");
  if (bytes.length > MAX_BYTES || bytes[0] !== 0xff || bytes[1] !== 0xd8) return fail("The poster image is too large or isn't a JPEG.");

  const saved = await prisma.posterImage.create({ data: { occasion: occasion.id, data: bytes, createdById: admin.id }, select: { id: true } });
  const origin = process.env.NEXTAUTH_URL?.replace(/\/$/, "") || "https://sancharichennai.vercel.app";
  try {
    await publishInstagramImage(`${origin}/api/poster-images/${saved.id}.jpg`, caption, `${occasion.headline}: a greeting poster from Sanchari Chennai`);
    return done(`Published your ${occasion.name} poster to Instagram.`);
  } catch (error) {
    console.error("[poster-publish] failed", error instanceof Error ? error.message : "Unknown error");
    return fail(error instanceof Error ? `Instagram didn't publish it: ${error.message}` : "Instagram didn't publish it. Try again later.");
  }
}
