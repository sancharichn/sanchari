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
} as const;

type Row = Awaited<ReturnType<typeof loadProposals>>[number];

function loadProposals(where: { year?: number; id?: string }) {
  return prisma.tripProposal.findMany({ where, select: proposalSelect, orderBy: [{ month: "asc" }, { startDate: "asc" }, { createdAt: "asc" }] });
}

function toItem(p: Row) {
  return {
    ...p,
    start: p.startDate ? isoDay(p.startDate) : null,
    end: p.endDate ? isoDay(p.endDate) : null,
    proposer: p.createdBy.name ?? "A member",
  };
}

export type ProposalItem = ReturnType<typeof toItem>;
export type PlaceOption = { id: string; name: string; region: string | null };

export async function getPlannerBoard(year: number) {
  const [rows, places] = await Promise.all([
    loadProposals({ year }),
    prisma.plannerPlace.findMany({ select: { id: true, name: true, region: true }, orderBy: { name: "asc" } }),
  ]);
  return { proposals: rows.map(toItem), places: places as PlaceOption[] };
}

export async function getProposal(id: string) {
  const [row] = await loadProposals({ id });
  return row ? toItem(row) : null;
}
