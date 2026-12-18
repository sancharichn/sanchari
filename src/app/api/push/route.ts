import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { pushConfigured } from "@/lib/push";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const subscription = z.object({
  endpoint: z.string().url().max(1000).refine((u) => u.startsWith("https://"), "https only"),
  keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(8).max(100) }),
});

/** Saves this device's notification subscription for the signed-in member. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!pushConfigured()) return NextResponse.json({ error: "Notifications aren't set up yet." }, { status: 503 });
  const parsed = subscription.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "That subscription isn't valid." }, { status: 400 });
  const { endpoint, keys } = parsed.data;
  const devices = await prisma.pushSubscription.count({ where: { userId: user.id } });
  if (devices >= 10) await prisma.pushSubscription.deleteMany({ where: { userId: user.id, id: { in: (await prisma.pushSubscription.findMany({ where: { userId: user.id }, orderBy: { lastUsedAt: "asc" }, take: devices - 9, select: { id: true } })).map((s) => s.id) } } });
  await prisma.pushSubscription.upsert({ where: { endpoint }, create: { userId: user.id, endpoint, p256dh: keys.p256dh, auth: keys.auth }, update: { userId: user.id, p256dh: keys.p256dh, auth: keys.auth, lastUsedAt: new Date() } });
  return NextResponse.json({ ok: true });
}

/** Forgets this device's subscription. */
export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { endpoint?: string } | null;
  if (body?.endpoint) await prisma.pushSubscription.deleteMany({ where: { userId: user.id, endpoint: body.endpoint } });
  return NextResponse.json({ ok: true });
}
