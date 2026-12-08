"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { cleanSpecialDays, type SpecialDay } from "@/lib/special-days";

/** The signed-in member's special days, or null when nobody is signed in. */
export async function loadCalendarDays(): Promise<SpecialDay[] | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const rows = await prisma.calendarSpecialDay.findMany({ where: { userId: user.id }, orderBy: [{ month: "asc" }, { day: "asc" }] });
  return cleanSpecialDays(rows);
}

/** Replaces the member's list with this one (cleaned and capped). Returns what was saved. */
export async function saveCalendarDays(input: unknown): Promise<{ ok: boolean; days: SpecialDay[] }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, days: [] };
  const days = cleanSpecialDays(input);
  await prisma.$transaction([
    prisma.calendarSpecialDay.deleteMany({ where: { userId: user.id } }),
    prisma.calendarSpecialDay.createMany({
      data: days.map((d) => ({ userId: user.id, month: d.month, day: d.day, label: d.label, kind: d.kind })),
    }),
  ]);
  return { ok: true, days };
}
