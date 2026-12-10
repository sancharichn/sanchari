import Link from "next/link";
import { FamilySummary } from "@/components/members/family-summary";
import { readCompanions, countTravellers } from "@/lib/family";
import { ArrowLeft, Download, ExternalLink, Trash2 } from "lucide-react";
import { deleteTrip, removeRegistration } from "@/actions/admin";
import { TripAccountsPanel } from "@/components/admin/trip-accounts-panel";
import { FeedbackResults } from "@/components/admin/feedback-results";
import { FeedbackOpenPanel, FeedbackQuestionsEditor } from "@/components/admin/feedback-setup";
import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
import { ApprovalSelect, GearToggle } from "@/components/admin/roster-controls";
import { StatusSwitcher } from "@/components/admin/status-switcher";
import { TripForm, type CoverOption, type TripFormValues } from "@/components/admin/trip-form";
import { StatusBadge } from "@/components/trips/trip-status";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AdminTrip, TripResponse } from "@/lib/admin-queries";
import { formatDate, formatDateRange, toDateInputValue, toPaise } from "@/lib/format";
import { tripPath } from "@/lib/trip-url";
import { parseExtraQuestions } from "@/lib/feedback";
import { InstagramPublisher } from "@/components/admin/instagram-publisher";
import { OperationsPanel } from "@/components/admin/operations-panel";
import { FeedbackFollowUp } from "@/components/admin/feedback-followup";
import { expectedPayment, travellerCharges } from "@/lib/operations";
import { IncidentClose, IncidentControls, TaskEditor, TaskToggle, TripTaskControls } from "@/components/admin/trip-ops-controls";
import { isPublicStatus, parseItinerary, PAYMENT_LABEL, splitRoster, tripTypeLabel } from "@/lib/trips";
import { TripEmailButton } from "@/components/admin/trip-email-button";
import { TripCommunicationPanel } from "@/components/admin/trip-communication-panel";
import { TripWhatsappPanel } from "@/components/admin/trip-whatsapp-panel";
import { TripJourneyPanel } from "@/components/admin/trip-journey-panel";
import { ledgerForTrip } from "@/lib/trip-ledger-data";
import { paymentNudge, stageWhatsapp } from "@/lib/stage-messages";
import { currentStage, stageChecks, TRIP_STAGES, type TripStage } from "@/lib/trip-journey";

type Props = {
  trip: AdminTrip;
  payers: Array<{ id: string; label: string }>;
  adminId: string;
  tab?: string;
  responses: TripResponse[];
  verifiedOnly?: boolean;
  coverChoices?: CoverOption[];
  organisers?: Array<{ id: string; label: string }>;
  instagramConfigured?: boolean;
  interestCount?: number;
  siteUrl?: string;
};

export function AdminTripView({ trip, payers, adminId, tab, responses, verifiedOnly = false, coverChoices = [], organisers = [], instagramConfigured = false, interestCount = 0, siteUrl = "https://sancharichennai.vercel.app" }: Props) {
  const isMeetup = trip.kind === "MEETUP";
  const { confirmed, waitlisted } = splitRoster(trip.registrations, trip.maxCapacity);
  const roster = [
    ...confirmed.map((r) => ({ ...r, place: "Seat" })),
    ...waitlisted.map((r, i) => ({ ...r, place: `Waitlist ${i + 1}` })),
    ...trip.registrations.filter((r) => r.approvalStatus !== "APPROVED").map((r) => ({ ...r, place: r.approvalStatus === "DECLINED" ? "Declined" : "Pending approval" })),
  ];

  const names = new Map<string, string>();
  for (const r of trip.registrations) names.set(r.user.id, r.user.name ?? r.user.email);
  for (const e of trip.expenses) names.set(e.paidById, e.paidBy.name ?? e.paidBy.email);
  const nameOf = (id: string) => names.get(id) ?? "Someone";

  const canDelete = trip.registrations.length + trip.expenses.length + trip.feedbacks.length + trip._count.responses === 0;
  const pendingApproval = trip.registrations.filter((registration) => registration.approvalStatus === "PENDING");
  const pendingPayment = isMeetup ? [] : confirmed.filter((registration) => registration.paymentStatus !== "PAID");
  const pendingArrival = confirmed.filter((registration) => registration.checkedInCount < registration.partySize);
  const unresolvedRides = confirmed.filter((registration) => registration.carpoolChoice === "NEED_RIDE" && !registration.carpoolMatched);
  const whatsappCandidates = [
    ...confirmed,
    ...waitlisted,
    ...(trip.status === "WAITLIST" ? trip.registrations.filter((registration) => registration.approvalStatus === "PENDING") : []),
  ];
  const whatsappAudience = Array.from(new Map(whatsappCandidates.map((registration) => [registration.user.id, registration])).values());
  const groupEmailAudience = whatsappAudience.filter((registration) => !registration.user.deletedAt && Boolean(registration.user.email));
  const whatsappReachable = whatsappAudience.filter((registration) => registration.user.whatsappOptIn && !registration.user.deletedAt && /^\+?[1-9]\d{7,14}$/.test((registration.user.whatsappNumber ?? "").replace(/[ ()-]/g, "")));

  const now = Date.now();
  const stage = currentStage(trip);
  const itineraryDays = parseItinerary(trip.itinerary);
  const dueOf = (r: (typeof confirmed)[number]) => {
    const expected = expectedPayment(trip, r.companions, r.pricingSnapshot);
    const paid = trip.paymentEvents.filter((p) => p.registrationId === r.id).reduce((n, p) => n + toPaise(p.amount), 0);
    return expected === null ? 0 : Math.max(0, expected - paid) / 100;
  };
  const journeyChecks = stageChecks(stage, {
    meetup: isMeetup,
    hasCover: Boolean(trip.coverPhotoId),
    descriptionLength: trip.description.trim().length,
    priced: Boolean(trip.adultBudgetEst ?? trip.budgetEst),
    itineraryDays: itineraryDays.length,
    interestCount,
    pendingApprovals: pendingApproval.length,
    confirmedBookings: confirmed.length,
    unpaidBookings: pendingPayment.length,
    whatsappGroup: Boolean(trip.whatsappGroupInviteUrl),
    unmatchedRides: unresolvedRides.length,
    openTasks: trip.tasks.filter((task) => !task.completedAt).length,
    totalTasks: trip.tasks.length,
    feedbackForm: Boolean(trip.feedbackForm),
    feedbackOpen: Boolean(trip.feedbackForm?.isOpen),
    feedbackAnswers: trip._count.responses,
    notCheckedIn: pendingArrival.length,
    openIncidents: trip.incidents.filter((incident) => !incident.closedAt).length,
    expenses: trip.expenses.length,
    accountsSettled: isMeetup ? true : ledgerForTrip(trip).ledger.settled,
    started: trip.startDate.getTime() <= now,
    ended: trip.endDate.getTime() <= now,
  });
  const tripUrl = `${siteUrl.replace(/\/$/, "")}${tripPath(trip)}`;
  const messageTrip = { ...trip, itinerary: itineraryDays };
  const stageMessages = Object.fromEntries(TRIP_STAGES.map((s) => [s, stageWhatsapp(s, messageTrip, tripUrl)])) as Record<TripStage, string>;
  const nudges = isMeetup || !["CONFIRMED", "GETTING_READY"].includes(stage) ? [] : pendingPayment.flatMap((r) => {
    const number = (r.user.whatsappNumber ?? "").replace(/\D/g, "");
    const due = dueOf(r);
    return r.user.whatsappOptIn && !r.user.deletedAt && /^[1-9]\d{7,14}$/.test(number) && due > 0 ? [{ name: r.user.name ?? r.user.email, number, text: paymentNudge(r.user.name ?? r.user.email, messageTrip, due, tripUrl) }] : [];
  });

  const initialForm: TripFormValues = {
    title: trip.title,
    kind: trip.kind,
    minimumPriorEvents: String(trip.minimumPriorEvents),
    coverPhotoId: trip.coverPhotoId ?? "",
    location: trip.location,
    transportMode: trip.transportMode as TripFormValues["transportMode"],
    description: trip.description,
    startDate: toDateInputValue(trip.startDate),
    endDate: toDateInputValue(trip.endDate),
    maxCapacity: String(trip.maxCapacity),
    budgetEst: trip.budgetEst?.toString() ?? "",
    adultBudgetEst: trip.adultBudgetEst?.toString() ?? "",
    childBudgetEst: trip.childBudgetEst?.toString() ?? "",
    under5BudgetEst: trip.under5BudgetEst?.toString() ?? "0",
    status: trip.status,
    interestOpen: trip.interestOpen,
    itinerary: parseItinerary(trip.itinerary).map((d) => ({ title: d.title, details: d.details ?? "" })),
  };
  if (initialForm.itinerary.length === 0) initialForm.itinerary.push({ title: "", details: "" });

  const extras = parseExtraQuestions(trip.feedbackForm?.questions);

  const validTabs = isMeetup ? ["operations", "roster", "feedback", "tasks", "incidents", "details"] : ["operations", "roster", "expenses", "feedback", "tasks", "incidents", "details"];
  const defaultTabAlias = tab === "accounts" ? "expenses" : tab;
  const defaultTab = defaultTabAlias && validTabs.includes(defaultTabAlias) ? defaultTabAlias : "operations";

  return (
    <main id="main" className="container py-10 md:py-14 xl:max-w-[1360px]">
      <Link href="/admin/trips" className="inline-flex items-center gap-2 text-sm font-semibold text-lichen hover:text-mist">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Trips
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-end">
        <div>
          <StatusBadge status={trip.status} />
          <h1 className="stretch-semiwide mt-3 text-3xl font-bold leading-tight md:text-4xl">{trip.title}</h1>
          <p className="mt-2 text-lichen">
            {formatDateRange(trip.startDate, trip.endDate)}, {trip.location},{" "}
            {tripTypeLabel(trip.kind, trip.startDate, trip.endDate).toLowerCase()}
          </p>
          <p className="mt-2 text-sm text-signal">Transport: {trip.transportMode === "VAN_BUS" ? "Van / bus" : trip.transportMode === "CARPOOL" ? "Car pool" : "Self travel"}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href={tripPath(trip)} className={buttonVariants({ variant: "outline", size: "sm" })}>
              <ExternalLink className="size-4" aria-hidden="true" />
              Trip page
            </Link>
            <a href={`/admin/trips/${trip.id}/roster.csv`} className={buttonVariants({ variant: "outline", size: "sm" })}>
              <Download className="size-4" aria-hidden="true" />
              Complete trip CSV
            </a>
            {confirmed.length > 0 ? <TripEmailButton tripId={trip.id} meetup={isMeetup} /> : null}
            {trip.interestOpen ? <Link href={`/admin/trip-interest?tripId=${trip.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>Planning interest group</Link> : null}
          </div>
        </div>
        <details className="rounded-panel border border-ridge bg-basalt/60 p-4">
          <summary className="cursor-pointer text-sm font-semibold text-mist">Set the status by hand</summary>
          <p className="mt-2 text-xs text-lichen">Usually the trip journey below sets this for you.</p>
          <div className="mt-3"><StatusSwitcher tripId={trip.id} status={trip.status} /></div>
        </details>
      </div>

      <TripJourneyPanel
        tripId={trip.id}
        stage={stage}
        checks={journeyChecks}
        started={trip.startDate.getTime() <= now}
        ended={trip.endDate.getTime() <= now}
        whatsapp={stageMessages}
        nudges={nudges}
        audience={{ interested: interestCount, travellers: confirmed.filter((r) => r.user.email && !r.user.deletedAt).length }}
      />

      <section aria-labelledby="trip-desk-heading" className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3"><div><h2 id="trip-desk-heading" className="stretch-semiwide text-xl font-bold">Trip desk</h2><p className="mt-1 text-sm text-lichen">The few things that need an organiser&apos;s attention.</p></div><p className="text-sm text-lichen">{countTravellers(confirmed)} confirmed of {trip.maxCapacity} seats</p></div>
        <div className="mt-4 grid gap-px overflow-hidden rounded-panel border border-ridge bg-ridge sm:grid-cols-2 xl:grid-cols-4">
          <DeskSignal href={`/admin/trips/${trip.id}?tab=roster`} label="Awaiting approval" value={pendingApproval.length} note={pendingApproval.length ? "Review new requests" : "All requests reviewed"} urgent={pendingApproval.length > 0} />
          {!isMeetup ? <DeskSignal href={`/admin/trips/${trip.id}?tab=operations`} label="Payment to check" value={pendingPayment.length} note={pendingPayment.length ? "Review receipts" : "No pending payments"} urgent={pendingPayment.length > 0} /> : <DeskSignal href={`/admin/trips/${trip.id}?tab=operations`} label="Meetup readiness" value={pendingArrival.length} note="Check in attendees on the day" />}
          <DeskSignal href={`/admin/trips/${trip.id}?tab=operations`} label="Ride requests" value={unresolvedRides.length} note={unresolvedRides.length ? "Match a shared ride" : "No rides to arrange"} urgent={unresolvedRides.length > 0} />
          <DeskSignal href={`/admin/trips/${trip.id}?tab=tasks`} label="Open tasks" value={trip.tasks.filter((task) => !task.completedAt).length} note="Keep the departure plan moving" urgent={trip.tasks.some((task) => !task.completedAt)} />
        </div>
      </section>

      <InstagramPublisher tripId={trip.id} title={trip.title} configured={instagramConfigured} imageUrl={trip.coverPhotoId ? `/api/gallery/${encodeURIComponent(trip.coverPhotoId)}` : null} caption={`${trip.title}\n\n${trip.description.slice(0, 900)}\n\n${formatDateRange(trip.startDate, trip.endDate)} · ${trip.location}\n\nExplore the trip: https://sancharichennai.vercel.app${tripPath(trip)}\n\n#SanchariChennai #TravelWithNature #ChennaiTravelCommunity`} />

      <TripCommunicationPanel tripId={trip.id} meetup={isMeetup} audienceCount={confirmed.filter((registration) => Boolean(registration.user.email)).length} />
      <TripWhatsappPanel
        tripId={trip.id}
        tripTitle={trip.title}
        initialUrl={trip.whatsappGroupInviteUrl ?? ""}
        audienceCount={groupEmailAudience.length}
        members={whatsappReachable.map((registration) => ({
          name: registration.user.name ?? registration.user.email,
          number: (registration.user.whatsappNumber ?? "").replace(/\D/g, ""),
        }))}
        lastSent={trip.whatsappGroupInvitesSentAt ? formatDate(trip.whatsappGroupInvitesSentAt) : null}
      />

      <Tabs id="tabs" defaultValue={defaultTab} className="mt-10 scroll-mt-20">
        <TabsList aria-label="Manage this trip" className="flex h-auto w-full flex-wrap justify-start">
          <TabsTrigger value="operations">{isMeetup ? "Run meetup" : "Run trip"}</TabsTrigger>
          <TabsTrigger value="roster">
            Roster <Count n={countTravellers(trip.registrations)} />
          </TabsTrigger>
          {!isMeetup ? <TabsTrigger value="expenses">
            Accounts
          </TabsTrigger> : null}
          <TabsTrigger value="feedback">
            Feedback <Count n={trip._count.responses} />
          </TabsTrigger>
          <TabsTrigger value="tasks">Tasks <Count n={trip.tasks.filter((task) => !task.completedAt).length} /></TabsTrigger>
          <TabsTrigger value="incidents">Incidents <Count n={trip.incidents.filter((incident) => !incident.closedAt).length} /></TabsTrigger>
          <TabsTrigger value="details">Details</TabsTrigger>
        </TabsList>

        {/* Roster ---------------------------------------------------------- */}
        <TabsContent value="operations">
          <OperationsPanel tripId={trip.id} tripTitle={trip.title} paymentsEnabled={!isMeetup} holders={payers} defaultHolderId={adminId} people={roster.map((r) => ({ id: r.id, name: r.user.name ?? r.user.email, email: r.user.email, phone: r.user.phone, partySize: r.partySize, checkedInCount: r.checkedInCount, attendance: r.attendance, attendanceOpen: trip.startDate.getTime() <= Date.now(), travellerNames: [r.user.name ?? r.user.email, ...readCompanions(r.companions).map(person => person.name)], travellers: travellerCharges(trip, r.user.name ?? r.user.email, r.companions, r.pricingSnapshot), confirmed: r.place === "Seat", expected: isMeetup ? null : expectedPayment(trip, r.companions, r.pricingSnapshot), net: trip.paymentEvents.filter((p) => p.registrationId === r.id).reduce((n,p) => n+toPaise(p.amount),0), paymentStatus: r.paymentStatus, carpoolChoice: r.carpoolChoice, carpoolLocation: r.carpoolLocation, carpoolSeats: r.carpoolSeats, carpoolMatched: r.carpoolMatched }))} events={trip.paymentEvents.map((p) => ({ id: p.id, registrationId: p.registrationId, name: p.registration.user.name ?? p.registration.user.email, travellerKey: p.travellerKey, travellerName: p.travellerName, amount: p.amount.toString(), method: p.method, reference: p.reference, note: p.note, source: p.source, by: p.recordedBy.name ?? p.recordedBy.email, heldBy: p.heldBy ? p.heldBy.name ?? p.heldBy.email : p.recordedBy.name ?? p.recordedBy.email, date: formatDate(p.receivedAt) }))} importBatches={trip.paymentImports.map((batch) => ({ id: batch.id, fileName: batch.fileName, rowCount: batch.rowCount, importedCount: batch.importedCount, date: formatDate(batch.createdAt), by: batch.importedBy.name ?? batch.importedBy.email }))} />
          {!isMeetup ? <a className="mt-6 inline-block text-signal underline" href={`/admin/trips/${trip.id}/payments.csv`}>Export payment ledger</a> : null}
        </TabsContent>
        <TabsContent value="roster">
          <p className="text-sm text-lichen">
            {countTravellers(confirmed)} of {trip.maxCapacity} seats taken
            {waitlisted.length ? `, ${countTravellers(waitlisted)} on the waitlist` : ""}. Seats go in order of registration;
            removing someone moves the waitlist up.
          </p>
          {roster.length === 0 ? (
            <p className="mt-6 text-mist">Nobody has registered yet.</p>
          ) : (
            <div className="mt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Place</TableHead>
                    <TableHead>Approval</TableHead>
                    <TableHead>Member</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Emergency contact</TableHead>
                    <TableHead>Blood</TableHead>
                    <TableHead>Getting there</TableHead>
                    <TableHead>Car pool</TableHead>
                    {!isMeetup ? <><TableHead>Payment</TableHead><TableHead>Gear</TableHead></> : null}
                    <TableHead>
                      <span className="sr-only">Remove</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {roster.map((r) => {
                    const name = r.user.name ?? r.user.email;
                    return (
                      <TableRow key={r.id} className={r.place === "Seat" ? undefined : "opacity-80"}>
                        <TableCell className="stretch-narrow whitespace-nowrap font-semibold">{r.place}</TableCell>
                        <TableCell><ApprovalSelect registrationId={r.id} status={r.approvalStatus} /></TableCell>
                        <TableCell className="min-w-40">
                          <p className="font-semibold text-mist">{name}</p>
                          <p className="text-xs text-lichen">{r.user.email}</p>
                          <FamilySummary companions={r.companions} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {r.user.phone ? (
                            <a href={`tel:${r.user.phone.replace(/[^\d+]/g, "")}`} className="underline-offset-4 hover:underline">
                              {r.user.phone}
                            </a>
                          ) : (
                            <span className="text-lichen">Not given</span>
                          )}
                        </TableCell>
                        <TableCell className="min-w-44">{r.user.emergencyContact ?? <span className="text-lichen">Not given</span>}</TableCell>
                        <TableCell>{r.user.bloodGroup ?? <span className="text-lichen">—</span>}</TableCell>
                        <TableCell className="min-w-40">{r.vehicleDetails ?? <span className="text-lichen">Needs a seat</span>}</TableCell>
                        <TableCell className="min-w-44">{r.carpoolChoice === "NONE" ? <span className="text-lichen">No car pool</span> : `${r.carpoolChoice === "OFFER_RIDE" ? "Offers" : "Needs"} ${r.carpoolSeats ?? ""} from ${r.carpoolLocation ?? "—"}`}</TableCell>
                        {!isMeetup ? <><TableCell><Link href={`/admin/trips/${trip.id}?tab=operations`} className="text-sm font-semibold text-signal underline underline-offset-4">{PAYMENT_LABEL[r.paymentStatus]}</Link></TableCell><TableCell><GearToggle registrationId={r.id} checked={r.gearChecked} memberName={name} /></TableCell></> : null}
                        <TableCell>
                          <ConfirmActionButton
                            label="Remove"
                            ariaLabel={`Remove ${name}`}
                            icon={<Trash2 className="size-4" aria-hidden="true" />}
                            className="text-lichen hover:text-ember"
                            title={`Remove ${name}?`}
                            description="Their registration is deleted and the waitlist moves up. Their account and details stay."
                            confirmLabel="Remove registration"
                            pendingLabel="Removing…"
                            variant="ghost"
                            action={removeRegistration.bind(null, r.id)}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* Accounts -------------------------------------------------------- */}
        {!isMeetup ? (
          <TabsContent value="expenses">
            <TripAccountsPanel trip={trip} payers={payers} adminId={adminId} />
          </TabsContent>
        ) : null}

        {/* Feedback -------------------------------------------------------- */}
        <TabsContent value="feedback">
          <details className="mb-6 rounded-panel border border-ridge p-5"><summary className="cursor-pointer font-semibold">Private feedback follow-up ({responses.filter((r) => r.followUpStatus !== "RESOLVED").length} open)</summary><div className="mt-4 grid gap-4 md:grid-cols-2">{responses.map((r) => <article key={r.id} className="rounded-lg border border-ridge p-4"><p className="font-semibold">{r.anonymous ? "Anonymous traveller" : r.name || "Traveller"} · {r.overall}/5</p><p className="text-sm text-lichen">{r.leaderIdea || r.loved || "No written comment"}</p><FeedbackFollowUp id={r.id} status={r.followUpStatus} note={r.followUpNote} /></article>)}</div></details>
          <div className="grid gap-12">
            <FeedbackOpenPanel
              tripId={trip.id}
              tripTitle={trip.title}
              isOpen={Boolean(trip.feedbackForm?.isOpen)}
              tripVisible={isPublicStatus(trip.status)}
            />
            {responses.length > 0 ? (
              <FeedbackResults tripId={trip.id} responses={responses} extras={extras} verifiedOnly={verifiedOnly} />
            ) : (
              <p className="text-mist">
                No answers yet. Once the form is open, answers and scores appear here as they come in.
              </p>
            )}
            <div className="border-t border-ridge pt-10">
              {/* Keyed by trip only, so a page refresh (after saving, or opening the form) keeps the editor's
                  unsaved edits and its "Form saved" message. */}
              <FeedbackQuestionsEditor
                key={trip.id}
                tripId={trip.id}
                responseCount={trip._count.responses}
                initialIntro={trip.feedbackForm?.intro ?? ""}
                initialQuestions={extras}
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="tasks">
          <section className="rounded-panel border border-ridge bg-basalt p-6"><h2 className="text-xl font-bold">Trip tasks</h2><p className="mt-2 text-sm text-lichen">Keep the departure checklist visible to the whole organising team.</p><TripTaskControls tripId={trip.id} />{trip.tasks.length ? <ul className="mt-6 divide-y divide-ridge border-y border-ridge">{trip.tasks.map((task) => <li key={task.id} className="flex items-center justify-between gap-4 py-4"><div><p className={task.completedAt ? "text-lichen line-through" : "font-semibold text-mist"}>{task.title}</p><p className="mt-1 text-xs text-lichen">{task.owner?.name ?? task.owner?.email ?? "Unassigned"}{task.dueAt ? ` · due ${formatDate(task.dueAt)}` : ""}</p></div><div className="text-right"><span className={`block rounded-full border px-3 py-1 text-xs ${task.completedAt ? "border-emerald-400/40 text-emerald-200" : "border-signal/50 text-signal"}`}>{task.completedAt ? "Done" : "Open"}</span><TaskEditor id={task.id} title={task.title} ownerId={task.ownerId ?? ""} dueAt={task.dueAt ? toDateInputValue(task.dueAt) : ""} organisers={organisers} /><TaskToggle id={task.id} completed={Boolean(task.completedAt)} /></div></li>)}</ul> : null}</section>
        </TabsContent>

        <TabsContent value="incidents">
          <section className="rounded-panel border border-ridge bg-basalt p-6"><h2 className="text-xl font-bold">Incident log</h2><p className="mt-2 text-sm text-lichen">Record safety, transport, health, or conduct issues with an owner and follow-up action.</p><IncidentControls tripId={trip.id} />{trip.incidents.length ? <ul className="mt-6 divide-y divide-ridge border-y border-ridge">{trip.incidents.map((incident) => <li key={incident.id} className="py-4"><div className="flex items-start justify-between gap-4"><div><p className="font-semibold text-mist">{incident.title}</p><p className="mt-1 text-sm text-lichen">{incident.description}</p><p className="mt-2 text-xs text-lichen">Reported by {incident.reportedBy.name ?? incident.reportedBy.email}</p><IncidentClose id={incident.id} actionTaken={incident.actionTaken ?? ""} closed={Boolean(incident.closedAt)} /></div><span className={`rounded-full border px-3 py-1 text-xs ${incident.closedAt ? "border-emerald-400/40 text-emerald-200" : "border-signal/50 text-signal"}`}>{incident.closedAt ? "Closed" : incident.severity}</span></div></li>)}</ul> : null}</section>
        </TabsContent>

        {/* Details --------------------------------------------------------- */}
        <TabsContent value="details">
          <div className="max-w-3xl">
            <TripForm tripId={trip.id} initial={initialForm} photos={coverChoices} />
            <div className="mt-14 rounded-panel border border-ember/40 p-6">
              <h2 className="text-lg font-bold">Delete this trip</h2>
              {canDelete ? (
                <>
                  <p className="mt-1 text-sm text-lichen">Nobody has registered, spent or reviewed anything, so it can go.</p>
                  <div className="mt-4">
                    <ConfirmActionButton
                      label="Delete trip"
                      title={`Delete ${trip.title}?`}
                      description="The trip and its itinerary are deleted for good."
                      confirmLabel="Delete trip"
                      pendingLabel="Deleting…"
                      action={deleteTrip.bind(null, trip.id)}
                      redirectTo="/admin/trips"
                    />
                  </div>
                </>
              ) : (
                <p className="mt-1 text-sm text-lichen">
                  This trip has registrations, expenses or feedback, so it stays in the records. Set its status to Archived
                  to hide it from the site.
                </p>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </main>
  );
}

function DeskSignal({ href, label, value, note, urgent = false }: { href: string; label: string; value: number; note: string; urgent?: boolean }) {
  return <Link href={href} className="block bg-basalt p-4 transition-colors hover:bg-white/[0.04]"><p className="text-sm text-lichen">{label}</p><p className={`stretch-narrow mt-2 text-3xl font-bold ${urgent ? "text-signal" : "text-mist"}`}>{value}</p><p className="mt-1 text-xs text-lichen">{note}</p></Link>;
}

function Count({ n }: { n: number }) {
  return <span className="stretch-narrow tabular-nums opacity-70">{n}</span>;
}

