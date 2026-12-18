import { PageOpening } from "@/components/site/page-opening";
import { MemberDataControls } from "@/components/admin/governance-controls";
import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";
import Link from "next/link";
import { FamilySummary } from "@/components/members/family-summary";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { ProfileForm } from "@/components/members/profile-form";
import { SiteNewsToggle } from "@/components/members/site-news-toggle";
import { Avatar } from "@/components/site/site-header";
import { StatusBadge } from "@/components/trips/trip-status";
import { buttonVariants } from "@/components/ui/button";
import { formatDateRange } from "@/lib/format";
import { getMemberProfile, getMyTrips } from "@/lib/queries";
import { tripPath } from "@/lib/trip-url";
import { requireUser } from "@/lib/session";
import { PAYMENT_LABEL } from "@/lib/trips";
import { PersonalizationForm } from "@/components/members/personalization-form";
import { MemberJourney } from "@/components/trips/member-journey";
import { ProfileSpecialDays } from "@/components/members/profile-special-days";
import { AppSetup } from "@/components/site/app-setup";
import { profileSpecialDays } from "@/lib/special-days";
import { currentStage, memberJourney } from "@/lib/trip-journey";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your trips", robots: { index: false } };

export default async function ProfilePage() {
  const user = await requireUser("/profile");
  const [profile, trips] = await Promise.all([getMemberProfile(user.id), getMyTrips(user.id)]);

  const interests = await prisma.tripInterest.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } });
  const interestTrips = await prisma.trip.findMany({ where: { id: { in: interests.filter((item) => item.journey.startsWith("trip:")).map((item) => item.journey.slice(5)) } }, select: { id: true, slug: true, title: true } });
  const interestTripMap = new Map(interestTrips.map((trip) => [trip.id, trip]));
  const answeredTrips = new Set((await prisma.feedbackResponse.findMany({ where: { userId: user.id }, select: { tripId: true } })).map((a) => a.tripId));
  const interestedTrips = new Set(interests.map((i) => i.journey));
  const notificationPreferences = await prisma.user.findUnique({ where: { id: user.id }, select: { whatsappOptIn: true, whatsappNumber: true, siteNewsOptOut: true } });
  const requests = await prisma.dataRequest.findMany({ where: { userId: user.id, kind: "DELETE" }, orderBy: { createdAt: "desc" }, take: 5 });
  const profileChecks = [
    { label: "Phone", done: Boolean(profile?.phone) },
    { label: "Emergency contact", done: Boolean(profile?.emergencyContact) },
    { label: "Profile photo", done: Boolean(profile?.image) },
    { label: "Birthday", done: Boolean(profile?.birthdayMonth && profile?.birthdayDay) },
  ];
  const completeChecks = profileChecks.filter((check) => check.done).length;
  const upcomingTrips = trips.filter((item) => !["COMPLETED", "ARCHIVED"].includes(item.trip.status)).length;
  const completedTrips = trips.filter((item) => item.trip.status === "COMPLETED").length;

  return (
    <main id="main">
      <PageOpening kicker="Your trips and details" title={profile?.name ?? "Your profile"} photo={9}>
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={profile?.name ?? user.name} image={profile?.image ?? user.image} size={48} />
          <p className="min-w-0 truncate">{profile?.email ?? user.email}</p>
          <SignOutButton size="sm" />
        </div>
        <p className="mt-4">
          <Link href="/trail" className="inline-flex items-center gap-2 rounded-full border border-signal/60 bg-black/30 px-4 py-2 text-sm font-bold text-signal hover:bg-signal hover:text-night">
            See your trail passport: stamps, places and badges
          </Link>
        </p>
      </PageOpening>
      <div className="mobile-glass-screen container py-10 md:py-14">

      <section aria-labelledby="profile-ready-heading" className="mt-8 rounded-panel border border-ridge bg-basalt/70 p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div><h2 id="profile-ready-heading" className="font-bold text-mist">Profile readiness</h2><p className="mt-1 text-sm text-lichen">These details help organisers support you on a trip.</p></div>
          <p className="stretch-narrow text-2xl font-bold text-signal">{completeChecks}/{profileChecks.length}</p>
        </div>
        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          {profileChecks.map((check) => <li key={check.label} className="flex items-center gap-2 rounded-lg border border-ridge px-3 py-2 text-sm"><span aria-hidden="true" className={check.done ? "text-signal" : "text-lichen"}>{check.done ? "✓" : "○"}</span><span className={check.done ? "text-mist" : "text-lichen"}>{check.label}</span></li>)}
        </ul>
      </section>

      <section aria-labelledby="calendar-heading" className="mt-10 flex flex-wrap items-center gap-5 rounded-panel border border-[#4fbdb3]/40 bg-[linear-gradient(135deg,rgba(79,189,179,.14),rgba(17,31,34,.72))] p-5 sm:p-7">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/calendar/mark-cream.svg" alt="" className="w-14 shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 id="calendar-heading" className="text-2xl font-bold">
            Your 2027 calendar
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-lichen">
            Holidays, long weekends and Sanchari trip days, with members&apos; photos mixed just for you. Save any month as a
            phone wallpaper or download the year as a PDF.
          </p>
        </div>
        <Link href="/calendar" className={buttonVariants({ className: "shrink-0" })}>
          Open my calendar
        </Link>
      </section>

      <div className="mt-6">
        <AppSetup />
      </div>

      <div className="mt-6">
        <ProfileSpecialDays profileDays={profileSpecialDays({ birthdayMonth: profile?.birthdayMonth ?? null, birthdayDay: profile?.birthdayDay ?? null }, profile?.familyMembers ?? [])} />
      </div>

      <section aria-labelledby="personalization-heading" className="mt-10 rounded-panel border border-signal/20 bg-[linear-gradient(135deg,rgba(216,201,104,.08),rgba(17,31,34,.72))] p-5 sm:p-7"><p className="text-xs font-bold uppercase tracking-[.16em] text-signal">Personalisation</p><h2 id="personalization-heading" className="mt-2 text-2xl font-bold">Shape your Sanchari experience</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-lichen">Choose the outings and pace you enjoy. These choices reorder homepage recommendations and make departure and carpool information more relevant to you.</p><div className="mt-6"><PersonalizationForm defaults={{ preferredTripKinds: profile?.preferredTripKinds ?? [], travelPace: profile?.travelPace ?? null, homeArea: profile?.homeArea ?? null }} /></div></section>

      <section className="profile-journey mt-6 grid gap-3 sm:grid-cols-3" aria-label="Your travel snapshot">
        <div><span>Upcoming</span><strong>{upcomingTrips}</strong><small>trip{upcomingTrips === 1 ? "" : "s"} ahead</small></div>
        <div><span>Travelled</span><strong>{completedTrips}</strong><small>shared journeys</small></div>
        <div><span>Family</span><strong>{profile?.familyMembers.length ?? 0}</strong><small>saved profiles</small></div>
      </section>

      {interests.length ? <section className="mt-10 rounded-panel border border-signal/30 bg-signal/5 p-5"><p className="text-xs uppercase tracking-widest text-signal">Planning interests saved</p><div className="mt-4 grid gap-3 sm:grid-cols-2">{interests.map((interest) => { const trip = interest.journey.startsWith("trip:") ? interestTripMap.get(interest.journey.slice(5)) : null; const title = trip?.title ?? "Sri Lanka 2027"; const href = trip ? `/trips/${trip.slug ?? trip.id}#interest` : "/trips/international-trip-to-sri-lanka-2027#interest"; return <article key={interest.id} className="rounded-xl border border-ridge bg-night/40 p-4"><h2 className="font-bold">{title}</h2><p className="mt-2 text-sm text-lichen">{interest.partySize} potential traveller(s) · planning only, not a booking.</p><Link href={href} className="mt-3 inline-block text-sm text-signal underline">View or update my interest</Link></article>; })}</div></section> : null}
      <section aria-labelledby="my-trips-heading" className="mt-14">
        <h2 id="my-trips-heading" className="stretch-semiwide text-2xl font-bold">
          Your trips
        </h2>
        {trips.length === 0 ? (
          <div className="mt-6 rounded-panel border border-ridge bg-basalt p-6">
            <p className="text-mist">You haven&apos;t registered for a trip yet.</p>
            <Link href="/trips" className={buttonVariants({ size: "sm", className: "mt-4" })}>
              See upcoming trips
            </Link>
          </div>
        ) : (
          <ul className="mt-6 border-b border-ridge">
            {trips.map((r) => {
              const over = r.trip.status === "COMPLETED";
              const journey = memberJourney({
                stage: currentStage(r.trip),
                meetup: r.trip.kind === "MEETUP",
                interested: interestedTrips.has(`trip:${r.trip.id}`),
                registration: { approvalStatus: r.approvalStatus, paymentStatus: r.paymentStatus, seat: r.position?.kind ?? null },
                feedbackGiven: answeredTrips.has(r.trip.id),
              });
              const place =
                r.approvalStatus === "PENDING"
                  ? "Waiting for approval"
                  : r.approvalStatus === "DECLINED"
                    ? "Not offered a seat"
                    : r.position?.kind === "waitlist"
                  ? over
                    ? "Was on the waitlist"
                    : `Waitlist, number ${r.position.place}`
                  : over
                    ? "Travelled"
                    : "Seat confirmed";
              return (
                <li key={r.id} className="border-t border-ridge">
                  <Link
                    href={tripPath(r.trip)}
                    className="group grid gap-3 py-5 transition-colors hover:bg-white/[0.02] md:grid-cols-[minmax(0,1fr)_10rem_10rem_8rem] md:items-center md:px-2"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-mist group-hover:text-signal">{r.trip.title}</p>
                      <p className="text-sm text-lichen">
                        {formatDateRange(r.trip.startDate, r.trip.endDate)}, {r.trip.location}
                      </p>
                    </div>
                    <p className="text-sm text-mist">{place}</p>
                    <p className="text-sm text-lichen">
                      Payment: <span className="text-mist">{PAYMENT_LABEL[r.paymentStatus]}</span>
                    </p>
                    <div className="md:text-right">
                      <StatusBadge status={r.trip.status} />
                    </div>
                  </Link>
                  <div className="max-w-xl md:px-2"><MemberJourney steps={journey.steps} next={journey.next} compact /></div>
                  <FamilySummary companions={r.companions} />
                  <Link href={`${tripPath(r.trip)}/passport`} className="mb-5 inline-flex text-sm font-semibold text-signal underline-offset-4 hover:underline">
                    Open trip passport
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="details-heading" className="mt-16">
        <h2 id="details-heading" className="stretch-semiwide text-2xl font-bold">
          Your details
        </h2>
        <p className="measure mt-3 text-lichen">
          Only organisers can see these. They&apos;re used to plan rides and to reach someone if anything goes wrong on a
          trip.
        </p>
        <div className="mt-8">
          <ProfileForm
            profile={{
              phone: profile?.phone ?? null,
              emergencyContact: profile?.emergencyContact ?? null,
              bloodGroup: profile?.bloodGroup ?? null,
              birthdayMonth: profile?.birthdayMonth ?? null,
      birthdayDay: profile?.birthdayDay ?? null,
      image: profile?.image ?? null,
              familyMembers: profile?.familyMembers ?? [],
            }}
          />
        </div>
      </section>
      {(user.role === "ADMIN" || user.staffRole) && <Link className="mt-8 block text-signal underline" href="/staff">Open staff workspace</Link>}
      <section aria-labelledby="news-heading" className="mt-12 rounded-panel border border-ridge bg-basalt p-6">
        <h2 id="news-heading" className="text-2xl font-bold">News emails</h2>
        <SiteNewsToggle receiving={!(notificationPreferences?.siteNewsOptOut ?? false)} />
      </section>
      <MemberDataControls optIn={notificationPreferences?.whatsappOptIn ?? false} number={notificationPreferences?.whatsappNumber ?? null} />
      {requests.map(r => <div className="mt-4 rounded-panel border border-ridge p-4" key={r.id}><p>Deletion request · {r.status} · {r.createdAt.toLocaleDateString("en-IN")}</p><p className="text-lichen">{r.note ?? "Awaiting organiser review."}</p></div>)}
      </div>
    </main>
  );
}
