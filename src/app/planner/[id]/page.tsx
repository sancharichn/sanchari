import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ClashNotice } from "@/components/planner/clash-notice";
import { Discussion } from "@/components/planner/discussion";
import { ImInButton } from "@/components/planner/im-in-button";
import { OrganiserControls } from "@/components/planner/organiser-controls";
import { ProposalMap } from "@/components/planner/proposal-map";
import { WithdrawProposalButton } from "@/components/planner/withdraw-button";
import { buttonVariants } from "@/components/ui/button";
import { firstName } from "@/lib/format";
import { MONTHS, PROPOSAL_STATUS_LABEL, whenLabel } from "@/lib/planner";
import { getClashCandidates, getProposal, getProposalComments } from "@/lib/planner-queries";
import { getCurrentUserSafe } from "@/lib/session";
import { KIND_OPTION_LABEL } from "@/lib/trips";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const p = await getProposal(params.id);
  return p ? { title: `${p.place.name}, ${MONTHS[p.month - 1]} ${p.year}` } : { title: "Trip planner" };
}

export default async function ProposalPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUserSafe();
  const p = await getProposal(params.id, user?.id);
  if (!p) notFound();
  const [comments, clashCandidates] = await Promise.all([getProposalComments(p.id), getClashCandidates(p.year)]);
  const span = { year: p.year, month: p.month, start: p.start, end: p.end };
  const mine = user?.id === p.createdById;

  return (
    <main id="main" className="container py-14 md:py-20">
      <Link href={`/planner?year=${p.year}`} className="inline-flex items-center gap-1.5 text-sm text-lichen hover:text-mist">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Trip planner {p.year}
      </Link>

      <div className="mt-6 grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          <p className="text-sm text-lichen">
            {KIND_OPTION_LABEL[p.kind]}, proposed by {firstName(p.proposer)}
          </p>
          <h1 className="stretch-wide mt-2 text-4xl font-extrabold leading-none md:text-5xl">{p.place.name}</h1>
          {p.place.region ? <p className="mt-2 text-lg text-lichen">{p.place.region}</p> : null}

          <dl className="mt-8 grid gap-6 border-y border-ridge py-6 sm:grid-cols-3">
            <div>
              <dt className="text-sm text-lichen">When</dt>
              <dd className="mt-1 font-semibold text-mist">
                {whenLabel(span)} {p.year}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-lichen">Status</dt>
              <dd className="mt-1 font-semibold text-mist">{PROPOSAL_STATUS_LABEL[p.status]}</dd>
            </div>
          </dl>

          <div className="mt-6">
            <ClashNotice span={span} candidates={clashCandidates} ignoreId={p.id} />
          </div>

          {p.note ? (
            <section aria-labelledby="why-heading" className="mt-8">
              <h2 id="why-heading" className="stretch-semiwide text-xl font-bold">
                Why this trip
              </h2>
              <p className="measure mt-3 whitespace-pre-line leading-relaxed text-mist/90">{p.note}</p>
            </section>
          ) : null}

          <ProposalMap
            id={p.id}
            mapUrl={p.mapUrl}
            mapQuery={p.mapQuery}
            placeLabel={p.place.region ? `${p.place.name}, ${p.place.region}` : p.place.name}
            canEdit={mine || user?.role === "ADMIN"}
          />

          {p.organiserNote ? (
            <section aria-labelledby="org-heading" className="mt-8 rounded-panel border border-signal/40 p-5">
              <h2 id="org-heading" className="font-bold text-mist">
                From the organisers
              </h2>
              <p className="mt-2 whitespace-pre-line text-mist/90">{p.organiserNote}</p>
            </section>
          ) : null}

          <Discussion
            proposalId={p.id}
            comments={comments}
            viewer={user ? { id: user.id, isAdmin: user.role === "ADMIN" } : null}
          />
        </div>

        <aside className="grid content-start gap-4">
          {user?.role === "ADMIN" ? (
            <OrganiserControls id={p.id} status={p.status} organiserNote={p.organiserNote} tripId={p.tripId} />
          ) : null}
          <div className="rounded-panel border border-ridge bg-basalt p-5">
            <p className="stretch-narrow text-5xl font-bold tabular-nums text-mist">{p.votes}</p>
            <p className="mt-1 text-sm text-lichen">
              {p.votes === 1 ? "person would join" : "people would join"}
            </p>
            {p.voters.length > 0 ? (
              <p className="mt-3 text-sm text-mist/90">{p.voters.map((n) => firstName(n)).join(", ")}</p>
            ) : null}
            <div className="mt-5">
              {user ? (
                <ImInButton id={p.id} joined={p.joined} disabled={p.status === "NOT_THIS_YEAR"} />
              ) : (
                <Link
                  href={`/signin?callbackUrl=${encodeURIComponent(`/planner/${p.id}`)}`}
                  className={buttonVariants({ size: "lg" })}
                >
                  Sign in to say you&apos;re in
                </Link>
              )}
            </div>
            <p className="mt-4 text-xs text-lichen">This isn&apos;t a booking. It helps organisers see which trips people want.</p>
          </div>
          {mine && p.status === "NEW" ? (
            <div className="rounded-panel border border-ridge bg-basalt p-5">
              <p className="text-sm text-lichen">Changed your mind? You can take it back until organisers act on it.</p>
              <div className="mt-3">
                <WithdrawProposalButton id={p.id} />
              </div>
            </div>
          ) : null}
        </aside>
      </div>
    </main>
  );
}
