"use server";

import { revalidatePath } from "next/cache";
import { done, fail, invalid, type ActionResult } from "@/lib/action-result";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { siteSurveySchema } from "@/lib/site-survey";

/** One set of answers per member; sending again replaces it. */
export async function saveSiteSurvey(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in to send your answers.");
  const parsed = siteSurveySchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  await prisma.siteSurveyResponse.upsert({
    where: { userId: user.id },
    create: { ...parsed.data, userId: user.id },
    update: parsed.data,
  });
  revalidatePath("/admin/feedback");
  return done("Thank you! Your answers help us shape the site. You can come back and change them any time.");
}
