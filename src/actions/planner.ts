"use server";

import { revalidatePath } from "next/cache";
import { withAudit } from "@/lib/action-audit";
import { done, fail, invalid, type ActionResult } from "@/lib/action-result";
import { firstName, fromDateInputValue } from "@/lib/format";
import { MONTHS, commentSchema, organiserUpdateSchema, placeKey, placeSchema, proposalSchema } from "@/lib/planner";
import { resolveMapsLink } from "@/lib/maps-resolve";
import { prisma } from "@/lib/prisma";
import { sendPush } from "@/lib/push";
import { getCurrentUser } from "@/lib/session";

const SIGN_IN = "Sign in to take part in planning.";
// Generous limits that still stop one account flooding the board.
const PLACES_PER_DAY = 20;
const PROPOSALS_PER_YEAR = 12;

/** Adds a place to the shared list, or returns the one that's already there under that name. */
export async function addPlannerPlace(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGN_IN);
  const parsed = placeSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const nameKey = placeKey(parsed.data.name);
  if (nameKey.length < 2) return fail("Name the place with letters, not just symbols.");
  const existing = await prisma.plannerPlace.findUnique({ where: { nameKey }, select: { id: true, name: true } });
  if (existing) return done(`${existing.name} is already on the list, so it's picked for you.`, existing);

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recent = await prisma.plannerPlace.count({ where: { createdById: user.id, createdAt: { gte: since } } });
  if (recent >= PLACES_PER_DAY) return fail("You've added a lot of places today. Try again tomorrow.");

  const place = await prisma.plannerPlace.create({
    data: { name: parsed.data.name, region: parsed.data.region, nameKey, createdById: user.id },
    select: { id: true, name: true },
  });
  revalidatePath("/planner");
  return done(`${place.name} is added. Everyone can now pick it.`, place);
}

export async function createProposal(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGN_IN);
  const parsed = proposalSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;

  const place = await prisma.plannerPlace.findUnique({ where: { id: v.placeId }, select: { id: true } });
  if (!place) return fail("That place is no longer on the list. Pick another.");
  const mine = await prisma.tripProposal.count({ where: { createdById: user.id, year: v.year } });
  if (mine >= PROPOSALS_PER_YEAR) return fail(`You've made ${PROPOSALS_PER_YEAR} proposals for ${v.year}. Withdraw one to add another.`);
  const map = v.mapUrl ? await resolveMapsLink(v.mapUrl) : null;
  if (v.mapUrl && !map) return { ok: false, message: "Check the Google Maps link.", fieldErrors: { mapUrl: MAP_LINK_HELP } };

  const proposal = await prisma.tripProposal.create({
    data: {
      year: v.year,
      month: v.month,
      startDate: v.startDate ? fromDateInputValue(v.startDate) : null,
      endDate: v.startDate ? fromDateInputValue(v.endDate ?? v.startDate) : null,
      kind: v.kind,
      placeId: v.placeId,
      note: v.note,
      mapUrl: map?.url ?? null,
      mapQuery: map?.query ?? null,
      createdById: user.id,
    },
    select: { id: true },
  });
  revalidatePath("/planner");
  return done("Your proposal is on the planner. Share it so others can weigh in.", proposal);
}

const MAP_LINK_HELP = "Paste a Google Maps link: open the place in Google Maps, tap Share, then Copy link.";

/** The proposer (or an organiser) adds, changes or removes the proposal's Google Maps location. */
export async function setProposalLocation(id: string, mapUrl: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGN_IN);
  const proposal = await prisma.tripProposal.findUnique({ where: { id: String(id) }, select: { id: true, createdById: true } });
  if (!proposal) return fail("That proposal no longer exists.");
  if (proposal.createdById !== user.id && user.role !== "ADMIN") return fail("Only the person who proposed it can change the location.");
  const raw = String(mapUrl ?? "").trim().slice(0, 800);
  const map = raw ? await resolveMapsLink(raw) : null;
  if (raw && !map) return { ok: false, message: "Check the Google Maps link.", fieldErrors: { mapUrl: MAP_LINK_HELP } };
  await prisma.tripProposal.update({ where: { id: proposal.id }, data: { mapUrl: map?.url ?? null, mapQuery: map?.query ?? null } });
  revalidatePath(`/planner/${proposal.id}`);
  revalidatePath("/planner");
  return done(map ? "Location saved." : "Location removed.");
}

/** Members can take back their own proposal until organisers have acted on it. */
export async function withdrawProposal(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGN_IN);
  const proposal = await prisma.tripProposal.findUnique({ where: { id }, select: { createdById: true, status: true } });
  if (!proposal) return fail("That proposal has already gone.");
  const isAdmin = user.role === "ADMIN";
  if (proposal.createdById !== user.id && !isAdmin) return fail("Only the person who proposed it can withdraw it.");
  if (proposal.status !== "NEW" && !isAdmin) return fail("Organisers are already working on this one. Ask them to drop it.");
  await prisma.tripProposal.delete({ where: { id } });
  revalidatePath("/planner");
  return done("Proposal withdrawn.");
}

/** "I'm in" on a proposal, or take it back. */
export async function toggleProposalVote(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGN_IN);
  const proposal = await prisma.tripProposal.findUnique({ where: { id }, select: { id: true, status: true } });
  if (!proposal) return fail("That proposal has gone.");
  const key = { proposalId_userId: { proposalId: id, userId: user.id } };
  const existing = await prisma.proposalVote.findUnique({ where: key });
  if (existing) {
    await prisma.proposalVote.delete({ where: key });
  } else {
    if (proposal.status === "NOT_THIS_YEAR") return fail("Organisers have set this one aside for this year.");
    await prisma.proposalVote.create({ data: { proposalId: id, userId: user.id } });
  }
  revalidatePath("/planner");
  revalidatePath(`/planner/${id}`);
  return done(existing ? "You're out of this one." : "You're in. Organisers will see you'd join.", { joined: !existing });
}

const COMMENTS_PER_HOUR = 30;

export async function addProposalComment(proposalId: string, input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGN_IN);
  const parsed = commentSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const proposal = await prisma.tripProposal.findUnique({ where: { id: proposalId }, select: { id: true } });
  if (!proposal) return fail("That proposal has gone.");
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const recent = await prisma.proposalComment.count({ where: { userId: user.id, createdAt: { gte: since } } });
  if (recent >= COMMENTS_PER_HOUR) return fail("You've written a lot in the last hour. Take a break and come back.");
  await prisma.proposalComment.create({ data: { proposalId, userId: user.id, body: parsed.data.body } });
  // Tell the proposer and others in the discussion (not the writer).
  const thread = await prisma.tripProposal.findUnique({ where: { id: proposalId }, select: { createdById: true, place: { select: { name: true } }, comments: { select: { userId: true } } } });
  if (thread) {
    const people = [thread.createdById, ...thread.comments.map((c) => c.userId)].filter((id) => id !== user.id);
    await sendPush(people, { title: `${firstName(user.name)} on ${thread.place.name}`, body: parsed.data.body.slice(0, 120), url: `/planner/${proposalId}`, tag: `proposal-${proposalId}` });
  }
  revalidatePath(`/planner/${proposalId}`);
  revalidatePath("/planner");
  return done("Posted.");
}

/** Writers can delete their own comments; organisers can delete any. */
export async function deleteProposalComment(commentId: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGN_IN);
  const comment = await prisma.proposalComment.findUnique({ where: { id: commentId }, select: { userId: true, proposalId: true } });
  if (!comment) return fail("That comment has already gone.");
  if (comment.userId !== user.id && user.role !== "ADMIN") return fail("You can only delete your own comments.");
  await prisma.proposalComment.delete({ where: { id: commentId } });
  revalidatePath(`/planner/${comment.proposalId}`);
  revalidatePath("/planner");
  return done("Comment deleted.");
}

const NO_ACCESS = "Only organisers can do that.";

/** Organisers move a proposal along (New, Shortlisted, Planned, Not this year) and leave a note for the group. */
export async function updateProposalStatus(id: string, input: unknown): Promise<ActionResult> {
  return withAudit(async () => {
    const user = await getCurrentUser();
    if (user?.role !== "ADMIN") return fail(NO_ACCESS);
    const parsed = organiserUpdateSchema.safeParse(input);
    if (!parsed.success) return invalid(parsed.error);
    const found = await prisma.tripProposal.findUnique({ where: { id }, select: { id: true } });
    if (!found) return fail("That proposal has gone.");
    await prisma.tripProposal.update({ where: { id }, data: parsed.data });
    revalidatePath("/planner");
    revalidatePath(`/planner/${id}`);
    return done("Saved. Everyone sees the new status.");
  });
}

/** Turns a proposal into a draft trip with its place, type and dates, and marks it Planned. */
export async function makeTripFromProposal(id: string): Promise<ActionResult> {
  return withAudit(async () => {
    const user = await getCurrentUser();
    if (user?.role !== "ADMIN") return fail(NO_ACCESS);
    const p = await prisma.tripProposal.findUnique({
      where: { id },
      select: {
        id: true, year: true, month: true, startDate: true, endDate: true, kind: true, note: true, mapUrl: true, tripId: true,
        place: { select: { name: true, region: true } },
        createdBy: { select: { name: true } },
      },
    });
    if (!p) return fail("That proposal has gone.");
    if (p.tripId) return done("This proposal already has a draft trip.", { tripId: p.tripId });

    // Without exact dates, the trip starts as a one-day placeholder on the 1st; organisers set the real dates.
    const start = p.startDate ?? new Date(Date.UTC(p.year, p.month - 1, 1));
    const end = p.endDate ?? start;
    const proposer = p.createdBy.name ?? "a member";
    const description = [
      p.note,
      p.mapUrl ? `Location: ${p.mapUrl}` : null,
      `Proposed in the trip planner by ${proposer} for ${MONTHS[p.month - 1]} ${p.year}.${p.startDate ? "" : " Dates to be fixed."}`,
    ].filter(Boolean).join("\n\n");

    const trip = await prisma.trip.create({
      data: {
        title: `${p.place.name}, ${MONTHS[p.month - 1]} ${p.year}`,
        kind: p.kind,
        location: p.place.region ? `${p.place.name}, ${p.place.region}` : p.place.name,
        description,
        startDate: start,
        endDate: end,
        maxCapacity: 20,
        status: "DRAFT",
      },
      select: { id: true },
    });
    await prisma.tripProposal.update({ where: { id }, data: { tripId: trip.id, status: "PLANNED" } });
    revalidatePath("/planner");
    revalidatePath(`/planner/${id}`);
    revalidatePath("/admin/trips");
    return done("Draft trip created. Finish its details before opening registrations.", { tripId: trip.id });
  });
}
