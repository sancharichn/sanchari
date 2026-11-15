import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/*
 * Announcement emails carry a link that stops them without signing in.
 * The link holds the member's id and a keyed hash of it, so nobody can
 * unsubscribe someone else by guessing ids.
 */

function secret(): string {
  const value = process.env.NEXTAUTH_SECRET;
  if (!value) throw new Error("NEXTAUTH_SECRET must be set to sign unsubscribe links.");
  return value;
}

export function unsubscribeToken(userId: string): string {
  return createHmac("sha256", secret()).update(`site-news-unsubscribe:${userId}`).digest("base64url");
}

export function verifyUnsubscribeToken(userId: string, token: string): boolean {
  if (!userId || !token) return false;
  const expected = Buffer.from(unsubscribeToken(userId));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function unsubscribeUrl(origin: string, userId: string): string {
  return `${origin.replace(/\/$/, "")}/unsubscribe?u=${encodeURIComponent(userId)}&t=${unsubscribeToken(userId)}`;
}
