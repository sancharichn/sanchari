import Link from "next/link";
import { ArrowUpRight, Compass } from "lucide-react";
import { ContourField } from "@/components/site/contour-field";
import { dateBlock } from "@/lib/format";
import type { TripListItem } from "@/lib/queries";
import { showsSeats, tripTypeLabel } from "@/lib/trips";
import { tripPath } from "@/lib/trip-url";
import { SeatsMeter, StatusBadge } from "./trip-status";

/** Trips as photo cards: the cover photo sells the place, the date leads the text. */
export function TripCards({
  trips,
  emptyText,
  emptyActions,
}: {
  trips: TripListItem[];
  emptyText: React.ReactNode;
  /** Where to go next when there's nothing to show, such as past trips. */
  emptyActions?: React.ReactNode;
}) {
  if (trips.length === 0) {
    return (
      <div className="trip-empty flex flex-col gap-4 rounded-panel border border-dashed border-white/15 p-6 sm:flex-row sm:items-center sm:justify-between md:p-8">
        <div className="flex items-start gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-full border border-signal/40 text-signal">
            <Compass className="size-5" aria-hidden="true" />
          </span>
          <div className="text-sm leading-relaxed text-lichen">{emptyText}</div>
        </div>
        {emptyActions ? <div className="flex shrink-0 flex-wrap gap-2">{emptyActions}</div> : null}
      </div>
    );
  }
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {trips.map((trip) => (
        <li key={trip.id}>
          <TripCard trip={trip} />
        </li>
      ))}
    </ul>
  );
}

function TripCard({ trip }: { trip: TripListItem }) {
  const when = dateBlock(trip.startDate, trip.endDate);
  const type = tripTypeLabel(trip.kind, trip.startDate, trip.endDate);
  return (
    <Link
      href={tripPath(trip)}
      className="trip-card group flex h-full flex-col overflow-hidden rounded-panel border border-ridge bg-basalt transition-colors hover:border-signal/60"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-night">
        {trip.cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- already resized and cached by our own photo proxy
          <img
            src={trip.cover.src[960]}
            alt=""
            loading="lazy"
            decoding="async"
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <ContourField className="opacity-80" />
        )}
        {/* Keeps the date and badge readable on any photo. */}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/30" />
        <div className="absolute left-4 top-4">
          {trip.interestOpen && trip.status === "DRAFT" ? <span className="rounded-full border border-signal/70 bg-black/60 px-3 py-1 text-xs font-bold uppercase tracking-wider text-signal backdrop-blur-sm">Interest open</span> : <StatusBadge status={trip.status} className="bg-black/60 backdrop-blur-sm" />}
        </div>
        <p className="absolute bottom-4 left-4 text-mist">
          <span className="stretch-narrow block text-4xl font-bold leading-none tabular-nums">{when.days}</span>
          <span className="mt-1 block text-sm text-mist/85">{when.label}</span>
        </p>
        <span className="trip-card-open absolute bottom-4 right-4 inline-flex size-10 items-center justify-center rounded-full border border-white/35 bg-black/30 text-mist backdrop-blur-md"><ArrowUpRight className="size-5" /></span>
      </div>
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div>
          <h3 className="stretch-semiwide text-xl font-bold leading-snug text-mist transition-colors group-hover:text-signal">
            {trip.title}
          </h3>
          <p className="mt-1 text-sm text-lichen">
            {trip.location}, {type.toLowerCase()}
          </p>
        </div>
        {showsSeats(trip.status, trip.registered) ? (
          <SeatsMeter className="mt-auto" registered={trip.registered} confirmed={trip.confirmed} capacity={trip.maxCapacity} status={trip.status} />
        ) : null}
        <p className="trip-card-discover mt-auto inline-flex items-center gap-1 text-sm font-semibold text-signal">{trip.interestOpen ? "Register planning interest" : "Explore this trip"} <ArrowUpRight className="size-4" /></p>
      </div>
    </Link>
  );
}
