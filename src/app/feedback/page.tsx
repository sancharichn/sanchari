import { PageOpening } from "@/components/site/page-opening";
import type { Metadata } from "next";
import Link from "next/link";
import { MessageSquareHeart } from "lucide-react";
import { FeedbackCard, type FeedbackCardItem } from "@/components/members/feedback-card";
import { FeedbackForm } from "@/components/members/feedback-form";
import { buttonVariants } from "@/components/ui/button";
import { formatDateRange } from "@/lib/format";
import { getFeaturedReviews, getOpenFeedbackTrips, getRecentFeedback, reviewToCard } from "@/lib/queries";
import { tripPath } from "@/lib/trip-url";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Feedback" };

export default async function FeedbackPage() {
  const user = await requireUser("/feedback");
  const [notes, reviews, openTrips, attendedTrips] = await Promise.all([
    getRecentFeedback(40),
    getFeaturedReviews(40),
    getOpenFeedbackTrips(),
    prisma.tripRegistration.findMany({ where: { userId: user.id, approvalStatus: "APPROVED", checkedInCount: { gt: 0 }, trip: { status: "COMPLETED" } }, select: { tripId: true } }),
  ]);

  const attendedTripIds = new Set(attendedTrips.map((registration) => registration.tripId));
  const eligibleTrips = openTrips.filter((trip) => attendedTripIds.has(trip.id));
  // Picked quotes from trip feedback and members' notes, newest first.
  const items: FeedbackCardItem[] = [...reviews.map((r) => reviewToCard(r)), ...notes]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 40);

  return (
    <main id="main">
      <PageOpening title={<>Feedback</>} photo={35}>
        <p>What worked, what didn&apos;t, and what you&apos;d like next. After each trip, its feedback form is shared on
        WhatsApp; for anything else, write to us here.</p>
      </PageOpening>
      <div className="mobile-glass-screen container py-10 md:py-14">

      {eligibleTrips.length > 0 ? (
        <section aria-labelledby="open-heading" className="mt-12">
          <h2 id="open-heading" className="stretch-semiwide text-2xl font-bold">
            Tell us about a trip
          </h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {eligibleTrips.map((trip) => (
              <li key={trip.id} className="flex flex-col gap-4 rounded-panel border border-signal/50 bg-basalt p-5">
                <div>
                  <p className="font-bold text-mist">{trip.title}</p>
                  <p className="mt-1 text-sm text-lichen">
                    {formatDateRange(trip.startDate, trip.endDate)}, {trip.location}
                  </p>
                </div>
                <Link href={`${tripPath(trip)}/feedback`} className={buttonVariants({ size: "sm", className: "mt-auto self-start" })}>
                  <MessageSquareHeart className="size-4" aria-hidden="true" />
                  Give feedback
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-14 grid gap-14 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-16">
        <section aria-labelledby="recent-heading" className="min-w-0">
          <h2 id="recent-heading" className="stretch-semiwide text-2xl font-bold">
            Recent notes
          </h2>
          {items.length === 0 ? (
            <p className="mt-6 text-lichen">Nothing here yet. Be the first to write.</p>
          ) : (
            <ul className="mt-8 grid gap-5 sm:grid-cols-2">
              {items.map((item) => (
                <li key={item.id}>
                  <FeedbackCard item={item} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="write-heading" className="order-first lg:order-last">
          <h2 id="write-heading" className="stretch-semiwide text-2xl font-bold">
            Write to us
          </h2>
          <p className="mt-2 text-sm text-lichen">About the group in general: ideas, praise, things to fix.</p>
          <div className="mt-6">
            {attendedTrips.length ? <FeedbackForm /> : <div className="rounded-panel border border-ridge bg-basalt p-6"><p className="text-mist">General feedback opens after you have attended a Sanchari event.</p><p className="mt-2 text-sm text-lichen">Trip feedback is available only after an organiser records your attendance.</p></div>}
          </div>
        </section>
      </div>
      </div>
    </main>
  );
}
