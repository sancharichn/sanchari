import "server-only";
import { isoDay, type ClashCandidate } from "@/lib/planner";
import { prisma } from "@/lib/prisma";

const proposalSelect = {
  id: true,
  year: true,
  month: true,
  startDate: true,
  endDate: true,
  kind: true,
  note: true,
  mapUrl: true,
  mapQuery: true,
  status: true,
  organiserNote: true,
  tripId: true,
  createdAt: true,
  createdById: true,
  place: { select: { id: true, name: true, region: true } },
  createdBy: { select: { name: true } },
  votes: { select: { userId: true, user: { select: { name: true } } }, orderBy: { createdAt: "asc" } },
  _count: { select: { comments: true } },
} as const;

type Row = Awaited<ReturnType<typeof loadProposals>>[number];

function loadProposals(where: { year?: number; id?: string }) {
  return prisma.tripProposal.findMany({ where, select: proposalSelect, orderBy: [{ month: "asc" }, { startDate: "asc" }, { createdAt: "asc" }] });
}

function toItem(p: Row, viewerId?: string | null) {
  const { votes, _count, ...rest } = p;
  return {
    ...rest,
    comments: _count.comments,
    votes: votes.length,
    voters: votes.map((v) => v.user.name ?? "A member"),
    joined: Boolean(viewerId && votes.some((v) => v.userId === viewerId)),
    start: p.startDate ? isoDay(p.startDate) : null,
    end: p.endDate ? isoDay(p.endDate) : null,
    proposer: p.createdBy.name ?? "A member",
  };
}

export type ProposalItem = ReturnType<typeof toItem>;
export type PlaceOption = { id: string; name: string; region: string | null };

export async function getPlannerBoard(year: number, viewerId?: string | null) {
  const [rows, places] = await Promise.all([
    loadProposals({ year }),
    prisma.plannerPlace.findMany({ select: { id: true, name: true, region: true }, orderBy: { name: "asc" } }),
  ]);
  return { proposals: rows.map((r) => toItem(r, viewerId)), places: places as PlaceOption[] };
}

export async function getProposal(id: string, viewerId?: string | null) {
  const [row] = await loadProposals({ id });
  return row ? toItem(row, viewerId) : null;
}

export async function getProposalComments(proposalId: string) {
  const rows = await prisma.proposalComment.findMany({
    where: { proposalId },
    orderBy: { createdAt: "asc" },
    take: 300,
    select: { id: true, body: true, createdAt: true, userId: true, user: { select: { name: true, image: true } } },
  });
  return rows.map((c) => ({ id: c.id, body: c.body, createdAt: c.createdAt, userId: c.userId, name: c.user.name ?? "A member" }));
}

export type ProposalComment = Awaited<ReturnType<typeof getProposalComments>>[number];

/** Proposals and trips already on the calendar for a year, for the clash check. */
export async function getClashCandidates(year: number): Promise<ClashCandidate[]> {
  const from = new Date(Date.UTC(year - 1, 11, 25));
  const to = new Date(Date.UTC(year + 1, 0, 7));
  const [proposals, trips] = await Promise.all([
    prisma.tripProposal.findMany({
      where: { year, status: { not: "NOT_THIS_YEAR" } },
      select: { id: true, month: true, startDate: true, endDate: true, place: { select: { name: true } } },
    }),
    prisma.trip.findMany({
      where: { status: { notIn: ["DRAFT", "ARCHIVED"] }, startDate: { gte: from, lte: to } },
      select: { id: true, title: true, startDate: true, endDate: true },
    }),
  ]);
  return [
    ...proposals.map((p) => ({
      id: p.id,
      label: p.place.name,
      kind: "proposal" as const,
      year,
      month: p.month,
      start: p.startDate ? isoDay(p.startDate) : null,
      end: p.endDate ? isoDay(p.endDate) : null,
    })),
    ...trips.map((t) => {
      const start = isoDay(t.startDate);
      return {
        id: t.id,
        label: t.title,
        kind: "trip" as const,
        year: Number(start.slice(0, 4)),
        month: Number(start.slice(5, 7)),
        start,
        end: isoDay(t.endDate),
      };
    }),
  ];
}
