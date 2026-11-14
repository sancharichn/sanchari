import "server-only";
import { isoDay } from "@/lib/planner";
import { prisma } from "@/lib/prisma";

const proposalSelect = {
  id: true,
  year: true,
  month: true,
  startDate: true,
  endDate: true,
  kind: true,
  note: true,
  status: true,
  organiserNote: true,
  tripId: true,
  createdAt: true,
  createdById: true,
  place: { select: { id: true, name: true, region: true } },
  createdBy: { select: { name: true } },
  votes: { select: { userId: true, user: { select: { name: true } } }, orderBy: { createdAt: "asc" } },
} as const;

type Row = Awaited<ReturnType<typeof loadProposals>>[number];

function loadProposals(where: { year?: number; id?: string }) {
  return prisma.tripProposal.findMany({ where, select: proposalSelect, orderBy: [{ month: "asc" }, { startDate: "asc" }, { createdAt: "asc" }] });
}

function toItem(p: Row, viewerId?: string | null) {
  const { votes, ...rest } = p;
  return {
    ...rest,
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
