import "server-only";
import webpush from "web-push";
import { prisma } from "@/lib/prisma";

/*
 * Phone and browser notifications (Web Push). Needs VAPID keys in the environment:
 * NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT (a mailto: address).
 * Without them, nothing is sent and the "Turn on notifications" button stays hidden.
 */

export type PushMessage = { title: string; body: string; url: string; tag?: string };

export function pushConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

let ready = false;
function setup() {
  if (ready) return true;
  if (!pushConfigured()) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:sanchari.chn@gmail.com", process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  ready = true;
  return true;
}

/** Sends one notification to every device of these members. Never throws; returns how many went. */
export async function sendPush(userIds: string[], message: PushMessage): Promise<number> {
  if (!userIds.length || !setup()) return 0;
  const subs = await prisma.pushSubscription.findMany({ where: { userId: { in: [...new Set(userIds)] }, user: { deletedAt: null } } });
  const payload = JSON.stringify({ ...message, url: message.url.startsWith("/") ? message.url : "/" });
  let sent = 0;
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload, { TTL: 60 * 60 * 24 });
        sent++;
        await prisma.pushSubscription.update({ where: { id: sub.id }, data: { lastUsedAt: new Date() } }).catch(() => undefined);
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        // The browser forgot this subscription (uninstalled, notifications turned off): drop it.
        if (status === 404 || status === 410) await prisma.pushSubscription.delete({ where: { id: sub.id } }).catch(() => undefined);
        else console.error("[push] failed", status ?? (error instanceof Error ? error.message : "unknown"));
      }
    }),
  );
  return sent;
}
