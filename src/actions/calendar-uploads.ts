"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAdmin, getCurrentUser } from "@/lib/session";
import {
  CALENDAR_UPLOAD_MAX_BYTES,
  CALENDAR_UPLOAD_MAX_SIDE,
  CALENDAR_UPLOAD_THUMB_MAX_BYTES,
  CALENDAR_UPLOADS_PER_MEMBER,
  calendarUploadSrc,
} from "@/lib/calendar-upload";
import { sniffImageType } from "@/lib/shop-upload";

type Result = { ok: true; full: string; thumb: string; id: string } | { ok: false; message: string };

/** Shares a photo into the calendar's "Members' uploads" album, where every visitor can pick it. */
export async function shareCalendarPhoto(form: FormData): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Sign in to share a photo with members." };
  const file = form.get("file");
  const thumb = form.get("thumb");
  const width = Number(form.get("width"));
  const height = Number(form.get("height"));
  if (!(file instanceof File) || !(thumb instanceof File) || file.size === 0 || thumb.size === 0)
    return { ok: false, message: "Choose a photo first." };
  if (file.size > CALENDAR_UPLOAD_MAX_BYTES || thumb.size > CALENDAR_UPLOAD_THUMB_MAX_BYTES)
    return { ok: false, message: "That photo is too large even after shrinking. Try a smaller one." };
  if (![width, height].every((n) => Number.isInteger(n) && n > 0 && n <= CALENDAR_UPLOAD_MAX_SIDE))
    return { ok: false, message: "That photo couldn't be read. Try a JPEG or PNG." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const thumbBytes = new Uint8Array(await thumb.arrayBuffer());
  const mimeType = sniffImageType(bytes);
  if (!mimeType || !sniffImageType(thumbBytes)) return { ok: false, message: "Only JPEG, PNG or WebP photos can be shared." };
  const count = await prisma.calendarUpload.count({ where: { uploadedById: user.id } });
  if (count >= CALENDAR_UPLOADS_PER_MEMBER)
    return { ok: false, message: `You've shared ${CALENDAR_UPLOADS_PER_MEMBER} photos, the most for now. Your photo is still on your calendar.` };
  const row = await prisma.calendarUpload.create({
    data: { uploadedById: user.id, mimeType, data: Buffer.from(bytes), thumb: Buffer.from(thumbBytes), width, height },
    select: { id: true },
  });
  revalidatePath("/calendar");
  return { ok: true, id: row.id, full: calendarUploadSrc(row.id, "full"), thumb: calendarUploadSrc(row.id, "thumb") };
}

/** Removes a shared photo: the member who shared it, or an organiser. */
export async function removeCalendarUpload(id: string): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (!user || typeof id !== "string") return { ok: false };
  const row = await prisma.calendarUpload.findUnique({ where: { id }, select: { uploadedById: true } });
  if (!row) return { ok: false };
  if (row.uploadedById !== user.id && !(await getAdmin())) return { ok: false };
  await prisma.calendarUpload.delete({ where: { id } });
  revalidatePath("/calendar");
  revalidatePath("/admin/calendar-photos");
  return { ok: true };
}
