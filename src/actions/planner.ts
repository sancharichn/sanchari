"use server";

import { revalidatePath } from "next/cache";
import { done, fail, invalid, type ActionResult } from "@/lib/action-result";
import { fromDateInputValue } from "@/lib/format";
import { commentSchema, placeKey, placeSchema, proposalSchema } from "@/lib/planner";
import { prisma } from "@/lib/prisma";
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

  const proposal = await prisma.tripProposal.create({
    data: {
      year: v.year,
      month: v.month,
      startDate: v.startDate ? fromDateInputValue(v.startDate) : null,
      endDate: v.startDate ? fromDateInputValue(v.endDate ?? v.startDate) : null,
      kind: v.kind,
      placeId: v.placeId,
      note: v.note,
      createdById: user.id,
    },
    select: { id: true },
  });
  revalidatePath("/planner");
  return done("Your proposal is on the planner. Share it so others can weigh in.", proposal);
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
