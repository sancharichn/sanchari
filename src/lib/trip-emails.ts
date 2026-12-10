import { escapeHtml } from "@/lib/email-content";
import { formatDateRange } from "@/lib/format";
import { gmailConfigured, sendBirthdayEmail } from "@/lib/gmail";
import { tripPath } from "@/lib/trip-url";
import type { TripKind } from "@prisma/client";
import { CONTACT_EMAIL, INSTAGRAM_URL } from "@/lib/site";
import type { StageEmail } from "@/lib/stage-messages";

type TripEmailData = { id: string; slug: string | null; title: string; location: string; startDate: Date; endDate: Date; kind: TripKind; description?: string | null };

function shell(subject: string, body: string, link: string) {
  return `<div style="background:#102820;color:#f6f4ed;padding:32px;font-family:Arial,sans-serif;max-width:600px"><div style="padding-bottom:22px;border-bottom:1px solid #3d5b4f"><img src="${escapeHtml(link.split("/trips/")[0])}/brand/sanchari-logo.svg" width="170" height="56" alt="Sanchari Chennai" style="display:block;width:170px;height:auto"><p style="margin:10px 0 0;color:#e6d65c;letter-spacing:3px;font-size:12px">TRAVEL WITH NATURE</p></div><div style="margin:24px 0;padding:18px;border-radius:18px;background:linear-gradient(135deg,#1d4034,#315f50);border:1px solid #557d6c"><span style="font-size:30px">🌿</span><span style="display:inline-block;margin-left:10px;color:#dbe9d7;font-size:13px;letter-spacing:1px">A note from the trail</span></div><h1 style="font-size:30px;color:#e6d65c">${escapeHtml(subject)}</h1>${body}<p><a style="display:inline-block;padding:12px 18px;background:#e6d65c;color:#0a0a0a;text-decoration:none;border-radius:6px;font-weight:bold" href="${escapeHtml(link)}">Open your trip</a></p>${emailFooter()}</div>`;
}

export function emailFooter() { return `<div style="margin-top:28px;padding-top:18px;border-top:1px solid #3d5b4f;font-size:12px;color:#b8c8c2"><p style="margin:0 0 8px">Sanchari Chennai · Travel with Nature</p><p style="margin:0 0 8px">Email: <a href="mailto:${CONTACT_EMAIL}" style="color:#e6d65c">${CONTACT_EMAIL}</a></p><p style="margin:0">Instagram: <a href="${INSTAGRAM_URL}" style="color:#e6d65c">@${INSTAGRAM_URL.split("/").pop()}</a></p></div>`; }

export function tripBriefingMessage(trip: TripEmailData) {
  const meetup = trip.kind === "MEETUP";
  const subject = meetup ? "Your meetup is coming up" : "Your trip briefing";
  const body = `<h2>${escapeHtml(trip.title)}</h2><p>${escapeHtml(formatDateRange(trip.startDate, trip.endDate))} · ${escapeHtml(trip.location)}</p><p>${meetup ? "Your meetup is coming up soon. Please review the time, location and organiser updates before you join." : "Your place is confirmed. Please review the itinerary, packing information and travel arrangements before departure."}</p>`;
  return { subject, body };
}

export async function sendTripBriefingEmail(to: string, trip: TripEmailData, origin: string) {
  if (!gmailConfigured()) throw new Error("Gmail is not configured.");
  const message = tripBriefingMessage(trip);
  await sendBirthdayEmail(to, `${message.subject} · ${trip.title}`, shell(message.subject, message.body, `${origin.replace(/\/$/, "")}${tripPath(trip)}`));
}

export async function sendApprovalEmail(to: string, trip: TripEmailData, origin: string) {
  if (!gmailConfigured()) throw new Error("Gmail is not configured.");
  const subject = trip.kind === "MEETUP" ? "Your meetup registration is approved" : "Your trip registration is approved";
  const body = `<h2>${escapeHtml(trip.title)}</h2><p>${escapeHtml(formatDateRange(trip.startDate, trip.endDate))} · ${escapeHtml(trip.location)}</p><p>Your registration has been approved by the organiser. ${trip.kind === "MEETUP" ? "There is no payment required for this meetup." : "Please review the trip cost and contact the organiser about payment."}</p>`;
  await sendBirthdayEmail(to, `${subject} · ${trip.title}`, shell(subject, body, `${origin.replace(/\/$/, "")}${tripPath(trip)}`));
}

export async function sendTripCommunicationEmail(to: string, trip: TripEmailData, origin: string, subject: string, details: string) {
  if (!gmailConfigured()) throw new Error("Gmail is not configured.");
  const body = `<h2>${escapeHtml(trip.title)}</h2><p>${escapeHtml(formatDateRange(trip.startDate, trip.endDate))} · ${escapeHtml(trip.location)}</p><p style="white-space:pre-line;line-height:1.7">${escapeHtml(details)}</p>`;
  await sendBirthdayEmail(to, `${subject} · ${trip.title}`, shell(subject, body, `${origin.replace(/\/$/, "")}${tripPath(trip)}`));
}

export async function sendTripGroupInviteEmail(to: string, trip: TripEmailData, origin: string, inviteUrl: string) {
  if (!gmailConfigured()) throw new Error("Gmail is not configured.");
  const subject = `Join the ${trip.title} WhatsApp group`;
  const body = `<h2>${escapeHtml(trip.title)}</h2><p>${escapeHtml(formatDateRange(trip.startDate, trip.endDate))} · ${escapeHtml(trip.location)}</p><p>The organiser has created a WhatsApp group for trip updates and coordination.</p><p><a style="display:inline-block;padding:12px 18px;background:#25D366;color:#07140f;text-decoration:none;border-radius:6px;font-weight:bold" href="${escapeHtml(inviteUrl)}">Join the WhatsApp group</a></p><p style="font-size:12px;color:#b8c8c2">This private invite is intended for approved and waitlisted participants.</p>`;
  await sendBirthdayEmail(to, subject, shell(subject, body, `${origin.replace(/\/$/, "")}${tripPath(trip)}`));
}

export async function sendInterestGroupEmail(to: string, origin: string, subject: string, details: string, journeyTitle = "International Trip to Sri Lanka 2027", publicPath = "/trips/international-trip-to-sri-lanka-2027") {
  if (!gmailConfigured()) throw new Error("Gmail is not configured.");
  const link = `${origin.replace(/\/$/, "")}${publicPath}`;
  const body = `<div style="background:#102820;color:#f6f4ed;padding:32px;font-family:Arial,sans-serif;max-width:600px"><div style="padding-bottom:22px;border-bottom:1px solid #3d5b4f"><img src="${escapeHtml(origin.replace(/\/$/, ""))}/brand/sanchari-logo.svg" width="170" height="56" alt="Sanchari Chennai" style="display:block;width:170px;height:auto"><p style="margin:10px 0 0;color:#e6d65c;letter-spacing:3px;font-size:12px">TRAVEL WITH NATURE</p></div><div style="margin:24px 0;padding:18px;border-radius:18px;background:linear-gradient(135deg,#1d4034,#315f50);border:1px solid #557d6c"><span style="font-size:30px">🌿</span><span style="display:inline-block;margin-left:10px;color:#dbe9d7;font-size:13px;letter-spacing:1px">PLANNING CIRCLE</span></div><h1 style="font-size:30px;color:#e6d65c">${escapeHtml(subject)}</h1><h2 style="color:#f6f4ed">${escapeHtml(journeyTitle)}</h2><p style="white-space:pre-line;line-height:1.7;color:#dbe9d7">${escapeHtml(details)}</p><div style="margin:22px 0;padding:14px 16px;border-left:3px solid #e6d65c;background:#17362c;color:#dbe9d7;font-size:13px;line-height:1.6">This is a planning update for people who registered interest. It is not a confirmed booking, payment request or travel approval.</div><p><a style="display:inline-block;padding:12px 18px;background:#e6d65c;color:#0a0a0a;text-decoration:none;border-radius:6px;font-weight:bold" href="${escapeHtml(link)}">Review your interest</a></p>${emailFooter()}</div>`;
  await sendBirthdayEmail(to, `${subject} · ${journeyTitle}`, body);
}

/** A site-wide news email, with a one-click way to stop them. */
export function announcementHtml(origin: string, subject: string, body: string, linkPath: string, buttonLabel: string, unsubscribe: string) {
  const base = origin.replace(/\/$/, "");
  const button = linkPath ? `<p style="margin:26px 0"><a style="display:inline-block;padding:12px 18px;background:#e6d65c;color:#0a0a0a;text-decoration:none;border-radius:6px;font-weight:bold" href="${escapeHtml(base + linkPath)}">${escapeHtml(buttonLabel)}</a></p>` : "";
  return `<div style="background:#102820;color:#f6f4ed;padding:32px;font-family:Arial,sans-serif;max-width:600px"><div style="padding-bottom:22px;border-bottom:1px solid #3d5b4f"><img src="${escapeHtml(base)}/brand/sanchari-logo.svg" width="170" height="56" alt="Sanchari Chennai" style="display:block;width:170px;height:auto"><p style="margin:10px 0 0;color:#e6d65c;letter-spacing:3px;font-size:12px">TRAVEL WITH NATURE</p></div><h1 style="font-size:28px;color:#e6d65c;margin-top:26px">${escapeHtml(subject)}</h1><p style="white-space:pre-line;line-height:1.7;color:#dbe9d7">${escapeHtml(body)}</p>${button}${emailFooter()}<p style="margin-top:16px;font-size:12px;color:#b8c8c2">You get these emails because you're a member of the Sanchari Chennai site. <a href="${escapeHtml(unsubscribe)}" style="color:#e6d65c">Stop news emails</a>. Trip emails for trips you've joined still arrive.</p></div>`;
}

/** The email a member gets when their trip reaches a new stage (see stage-messages.ts). */
export async function sendStageEmail(to: string, trip: TripEmailData, origin: string, message: StageEmail) {
  if (!gmailConfigured()) throw new Error("Gmail is not configured.");
  const link = `${origin.replace(/\/$/, "")}${tripPath(trip)}${message.button.path}`;
  const list = message.list?.length ? `<ol style="line-height:1.8;color:#dbe9d7">${message.list.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ol>` : "";
  const body = `<h2>${escapeHtml(trip.title)}</h2>${message.paragraphs.map((p) => `<p style="line-height:1.7">${escapeHtml(p)}</p>`).join("")}${list}`;
  const html = shell(message.subject, body, link).replace(">Open your trip</a>", `>${escapeHtml(message.button.label)}</a>`);
  await sendBirthdayEmail(to, `${message.subject} · ${trip.title}`, html);
}
