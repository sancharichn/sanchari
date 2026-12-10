"use server";

import { revalidatePath } from "next/cache";
import { FAMILY_RELATIONSHIPS } from "@/lib/family";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { cleanSpecialDays, profileSpecialDays, type SpecialDay } from "@/lib/special-days";

export type CalendarDays = { days: SpecialDay[]; profileDays: SpecialDay[] };

async function profileDaysFor(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { birthdayMonth: true, birthdayDay: true, familyMembers: { select: { id: true, name: true, birthdayMonth: true, birthdayDay: true } } },
  });
  return user ? profileSpecialDays(user, user.familyMembers) : [];
}

/**
 * The signed-in member's days: the ones they added on the calendar, and the birthdays on their
 * profile (their own and their family's), which the calendar shows but doesn't edit. Null when
 * nobody is signed in.
 */
export async function loadCalendarDays(): Promise<CalendarDays | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const [rows, profileDays] = await Promise.all([
    prisma.calendarSpecialDay.findMany({ where: { userId: user.id }, orderBy: [{ month: "asc" }, { day: "asc" }] }),
    profileDaysFor(user.id),
  ]);
  return { days: cleanSpecialDays(rows), profileDays };
}

/** Replaces the member's own list with this one (cleaned and capped). Profile birthdays aren't stored here. */
export async function saveCalendarDays(input: unknown): Promise<{ ok: boolean; days: SpecialDay[] }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, days: [] };
  const days = cleanSpecialDays(input).filter((d) => d.source !== "profile");
  await prisma.$transaction([
    prisma.calendarSpecialDay.deleteMany({ where: { userId: user.id } }),
    prisma.calendarSpecialDay.createMany({
      data: days.map((d) => ({ userId: user.id, month: d.month, day: d.day, label: d.label, kind: d.kind, own: Boolean(d.own) })),
    }),
  ]);
  revalidatePath("/profile");
  return { ok: true, days };
}

/**
 * "Add Ammu to my family": a birthday typed on the calendar becomes a family member on the profile
 * (or gives an existing one their birthday), so trips and greetings know about them too.
 */
export async function addFamilyFromCalendar(input: { name: string; relationship: string; month: number; day: number }): Promise<{ ok: boolean; message: string; profileDays: SpecialDay[] }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Sign in to keep your family on your profile.", profileDays: [] };
  const name = String(input?.name ?? "").replace(/\s+/g, " ").trim().slice(0, 100);
  const relationship = FAMILY_RELATIONSHIPS.includes(input?.relationship as (typeof FAMILY_RELATIONSHIPS)[number]) ? input.relationship : "";
  const month = Number(input?.month) + 1;
  const day = Number(input?.day);
  const valid = Number.isInteger(month) && Number.isInteger(day) && month >= 1 && month <= 12 && new Date(Date.UTC(2000, month - 1, day)).getUTCMonth() === month - 1;
  if (name.length < 2 || !relationship || !valid) return { ok: false, message: "Add their name and how they're related to you.", profileDays: await profileDaysFor(user.id) };

  const family = await prisma.familyMember.findMany({ where: { userId: user.id }, select: { id: true, name: true } });
  const match = family.find((f) => f.name.toLowerCase() === name.toLowerCase() || f.name.split(" ")[0].toLowerCase() === name.toLowerCase());
  if (match) await prisma.familyMember.update({ where: { id: match.id }, data: { birthdayMonth: month, birthdayDay: day } });
  else if (family.length >= 20) return { ok: false, message: "Your profile already has 20 family members.", profileDays: await profileDaysFor(user.id) };
  else await prisma.familyMember.create({ data: { userId: user.id, name, relationship, birthdayMonth: month, birthdayDay: day } });
  revalidatePath("/profile");
  return { ok: true, message: match ? `${match.name}'s birthday is saved on your profile.` : `${name} is added to your family on your profile.`, profileDays: await profileDaysFor(user.id) };
}
