/** Contact details used across the site. */
export const CONTACT_EMAIL = "sanchari.chn@gmail.com";
export const INSTAGRAM_HANDLE = process.env.INSTAGRAM_HANDLE || "sanchari.chennai";
export const INSTAGRAM_URL = `https://instagram.com/${INSTAGRAM_HANDLE}`;

/**
 * The WhatsApp group (or community) invite link, set as WHATSAPP_GROUP_URL in Vercel. Only WhatsApp's
 * own invite addresses are accepted; anything else, or nothing, hides the WhatsApp buttons.
 */
export function whatsappGroupUrl(): string | null {
  const raw = process.env.WHATSAPP_GROUP_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    const ok = url.protocol === "https:" && ["chat.whatsapp.com", "whatsapp.com", "www.whatsapp.com", "wa.me"].includes(url.hostname);
    return ok ? url.href : null;
  } catch {
    return null;
  }
}
