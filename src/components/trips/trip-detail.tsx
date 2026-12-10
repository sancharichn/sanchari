import Link from "next/link";
import { countTravellers } from "@/lib/family";
import { ArrowLeft, MessageSquareHeart } from "lucide-react";
import { FeedbackCard } from "@/components/members/feedback-card";
import type { ProfileDefaults } from "@/components/members/register-dialog";
import { ContourField } from "@/components/site/contour-field";
import { buttonVariants } from "@/components/ui/button";
import { coverPhoto } from "@/lib/drive";
import { formatDateRange, formatINR } from "@/lib/format";
import { reviewToCard, type TripForPage } from "@/lib/queries";
import type { CurrentUser } from "@/lib/session";
import { isPublicStatus, parseItinerary, rosterPosition, splitRoster, STATUS_LABEL, tripTypeLabel } from "@/lib/trips";
import { tripPath } from "@/lib/trip-url";
import { ItineraryTrail } from "./itinerary-trail";
import { RegistrationPanel } from "./registration-panel";
import { TripAccounts } from "./trip-accounts";
import { StatusBadge } from "./trip-status";
import { InterestForm } from "./interest-form";
import { MemberJourney } from "./member-journey";
import { currentStage, memberJourney } from "@/lib/trip-journey";

export type TripViewer = { user: CurrentUser; profile: ProfileDefaults } | null;

/** The whole trip page, given its data. Kept separate from fetching so it can be previewed. */
export function TripDetail({ trip, viewer, planningInterest = null, feedbackGiven = false, now = new Date() }: { trip: TripForPage; viewer: TripViewer; planningInterest?: { partySize: number; note: string | null } | null; feedbackGiven?: boolean; now?: Date }) {
  const days = parseItinerary(trip.itinerary);
  const cover = coverPhoto(trip.coverPhotoId, trip.title);
  const started = trip.startDate.getTime() <= now.getTime();
  // Once a trip is under way, "posted closer to departure" and "to be confirmed" no longer make sense.
  const departed = started || trip.status === "ONGOING" || trip.status === "COMPLETED";
  const isAdmin = viewer?.user.role === "ADMIN";

  const { confirmed } = splitRoster(trip.registrations, trip.maxCapacity);
  const myRegistration = viewer ? (trip.registrations.find((r) => r.userId === viewer.user.id) ?? null) : null;
  const myPlace = myRegistration ? rosterPosition(trip.registrations, trip.maxCapacity, myRegistration.id) : null;
  const travelling = myPlace?.kind === "confirmed";

  const journey = viewer && (myRegistration || planningInterest)
    ? memberJourney({
        stage: currentStage(trip),
        meetup: trip.kind === "MEETUP",
        interested: Boolean(planningInterest),
        registration: myRegistration ? { approvalStatus: myRegistration.approvalStatus, paymentStatus: myRegistration.paymentStatus, seat: myPlace?.kind === "confirmed" ? "confirmed" : myPlace?.kind === "waitlist" ? "waitlist" : null } : null,
        feedbackGiven,
      })
    : null;

  const showAccounts = Boolean(viewer) && (travelling || isAdmin);
  const feedbackOpen = Boolean(trip.feedbackForm?.isOpen) && isPublicStatus(trip.status);
  const reviews = trip.responses.map((r) => reviewToCard(r));
  const publicTripPath = tripPath(trip);
  const feedbackHref = `${publicTripPath}/feedback`;

  return (
    <main id="main" className="mobile-glass-screen">
      <header className="relative isolate overflow-hidden border-b border-ridge">
        {cover ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- already resized and cached by our own photo proxy */}
            <img
              src={cover.src[1600]}
              srcSet={`${cover.src[960]} 960w, ${cover.src[1600]} 1600w`}
              sizes="100vw"
              alt=""
              fetchPriority="high"
              className="absolute inset-0 -z-10 size-full object-cover"
            />
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/75 to-night/35" />
          </>
        ) : (
          <ContourField className="opacity-70 [mask-image:linear-gradient(to_bottom,black_35%,transparent)]" />
        )}
        <div className="container relative py-12 md:py-16">
          <Link href="/trips" className="inline-flex items-center gap-2 text-sm font-semibold text-lichen hover:text-mist">
            <ArrowLeft className="size-4" aria-hidden="true" />
            All trips
          </Link>

          {!isPublicStatus(trip.status) && !trip.interestOpen ? (
            <p className="mt-6 max-w-xl rounded-[10px] border border-dashed border-lichen/60 px-4 py-3 text-sm text-mist">
              This trip is {STATUS_LABEL[trip.status].toLowerCase()}, so only organisers can see this page.
            </p>
          ) : null}

          <div className="mt-6">
            {trip.interestOpen && trip.status === "DRAFT" ? <span className="rounded-full border border-signal/70 px-3 py-1 text-xs font-bold uppercase tracking-[.14em] text-signal">Interest open · planning stage</span> : <StatusBadge status={trip.status} />}
          </div>
          <h1 className="stretch-wide mt-4 max-w-4xl text-[2rem] font-extrabold sm:text-4xl leading-[0.95] tracking-[-0.01em] md:text-5xl">
            {trip.title}
          </h1>

          <dl className="trip-facts-panel mt-10 grid max-w-4xl grid-cols-2 gap-x-6 gap-y-6 p-5 md:grid-cols-4 md:p-6">
            <Fact label="When" value={formatDateRange(trip.startDate, trip.endDate)} />
            <Fact label="Where" value={trip.location} />
            <Fact label="Transport" value={trip.transportMode === "VAN_BUS" ? "Van / bus" : trip.transportMode === "CARPOOL" ? "Car pool" : "Self travel"} />
            <Fact label="Type" value={tripTypeLabel(trip.kind, trip.startDate, trip.endDate)} />
            {trip.budgetEst || !departed ? (
              <Fact label="Estimated cost" value={trip.adultBudgetEst || trip.budgetEst ? `Adult ${formatINR(trip.adultBudgetEst ?? trip.budgetEst!)} · Age 5–12 ${formatINR(trip.childBudgetEst ?? trip.adultBudgetEst ?? trip.budgetEst!)} · Under 5 ${formatINR(trip.under5BudgetEst ?? 0)}` : "To be confirmed"} />
            ) : null}
          </dl>
        </div>
      </header>

      <div className="container grid gap-14 py-14 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
        <div className="min-w-0 space-y-16">
          <section aria-labelledby="about-heading">
            <h2 id="about-heading" className="stretch-semiwide text-2xl font-bold">
              About this trip
            </h2>
            <p className="measure mt-5 whitespace-pre-line leading-relaxed text-mist/90">{trip.description}</p>
          </section>

          {days.length > 0 || !departed ? (
            <section aria-labelledby="plan-heading">
              <h2 id="plan-heading" className="stretch-semiwide text-2xl font-bold">
                Day by day
              </h2>
              <div className="mt-8">
                <ItineraryTrail days={days} />
              </div>
            </section>
          ) : null}

          {showAccounts && viewer ? (
            <TripAccounts tripId={trip.id} viewerId={viewer.user.id} />
          ) : null}

          {trip.status === "COMPLETED" || feedbackOpen || reviews.length > 0 ? (
            <section aria-labelledby="reviews-heading">
              <h2 id="reviews-heading" className="stretch-semiwide text-2xl font-bold">
                From the people who went
              </h2>
              {feedbackOpen ? (
                <div className="mt-6 flex max-w-2xl flex-wrap items-center justify-between gap-4 rounded-panel border border-signal/50 bg-basalt p-5">
                  <p className="text-mist">
                    <span className="font-semibold">Were you on this trip?</span>{" "}
                    <span className="text-lichen">Tell us how it went. It takes about three minutes.</span>
                  </p>
                  <Link href={feedbackHref} className={buttonVariants({ size: "sm" })}>
                    <MessageSquareHeart className="size-4" aria-hidden="true" />
                    Give feedback
                  </Link>
                </div>
              ) : null}
              {reviews.length > 0 ? (
                <ul className="mt-8 grid gap-5 sm:grid-cols-2">
                  {reviews.map((item) => (
                    <li key={item.id}>
                      <FeedbackCard item={item} showTrip={false} />
                    </li>
                  ))}
                </ul>
              ) : trip.status === "COMPLETED" ? (
                <p className="mt-6 text-lichen">No reviews on the site yet.</p>
              ) : null}
            </section>
          ) : null}
        </div>

        <aside className="order-first lg:sticky lg:top-24 lg:order-last lg:self-start">
          {journey ? <MemberJourney steps={journey.steps} next={journey.next} /> : null}
          {feedbackOpen ? (
            <Link
              href={feedbackHref}
              className="mb-4 flex items-center gap-3 rounded-panel border border-signal/50 bg-basalt p-4 text-sm font-semibold text-mist transition-colors hover:border-signal"
            >
              <MessageSquareHeart className="size-5 text-signal" aria-hidden="true" />
              Were you on this trip? Give feedback
            </Link>
          ) : null}
          {trip.interestOpen ? <section id="interest" className="scroll-mt-24 rounded-panel border border-signal/40 bg-signal/5 p-5"><p className="text-xs font-bold uppercase tracking-[.15em] text-signal">Planning stage</p><h2 className="mt-2 text-xl font-bold">Join the interest group</h2><p className="mt-2 text-sm leading-6 text-lichen">Help organisers understand possible group size and preferences. This is not a booking, approval or payment commitment.</p>{viewer ? <InterestForm saved={planningInterest} journey={`trip:${trip.id}`} /> : <Link href={`/signin?callbackUrl=${encodeURIComponent(`${publicTripPath}#interest`)}`} className={buttonVariants({ className: "mt-5" })}>Sign in to register interest</Link>}</section> : <div id="register" className="scroll-mt-24">
          <RegistrationPanel
            trip={trip}
            registered={countTravellers(trip.registrations)}
            confirmed={countTravellers(confirmed)}
            started={started}
            viewer={
              viewer
                ? {
                    isAdmin,
                    profile: viewer.profile,
                    registration: myRegistration,
                    place: myPlace,
                  }
                : null
            }
          />
          </div>}
        </aside>
      </div>
      <div className="trip-mobile-action lg:hidden"><a href={trip.interestOpen ? "#interest" : "#register"}>{trip.interestOpen ? (planningInterest ? "Update your interest" : "Join the interest group") : myRegistration ? "Your trip status" : "Register for this trip"}</a></div>
    </main>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-lichen">{label}</dt>
      <dd className="mt-1 font-semibold leading-snug text-mist">{value}</dd>
    </div>
  );
}
