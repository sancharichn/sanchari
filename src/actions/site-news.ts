"use server";

import { revalidatePath } from "next/cache";
import { done, fail, type ActionResult } from "@/lib/action-result";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { verifyUnsubscribeToken } from "@/lib/site-news";

/** From the profile page: turn announcement emails on or off. */
export async function setSiteNews(receive: boolean): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in to change your email settings.");
  await prisma.user.update({ where: { id: user.id }, data: { siteNewsOptOut: !receive } });
  revalidatePath("/profile");
  return done(receive ? "You'll get news about new trips and the site." : "You won't get news emails any more. Trip emails still reach you.");
}

/** From the link in an email: works without signing in, using the signed link. */
export async function unsubscribeFromSiteNews(userId: string, token: string): Promise<ActionResult> {
  if (!verifyUnsubscribeToken(userId, token)) return fail("This link isn't valid. Sign in and turn news emails off on your profile.");
  const updated = await prisma.user.updateMany({ where: { id: userId, deletedAt: null }, data: { siteNewsOptOut: true } });
  if (updated.count === 0) return fail("We couldn't find that account.");
  return done("Done. You won't get news emails from Sanchari Chennai any more. Emails about trips you've registered for still reach you.");
}
