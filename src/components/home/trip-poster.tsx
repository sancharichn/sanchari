import Link from "next/link";
import { ContourField } from "@/components/site/contour-field";
import type { JourneyTeaser } from "@/lib/featured-journeys";
import { dateBlock } from "@/lib/format";
import type { TripListItem } from "@/lib/queries";
import { STATUS_LABEL, seatSummary, showsSeats, tripTypeLabel } from "@/lib/trips";
import { tripPath } from "@/lib/trip-url";
import s from "./home.module.css";

/** A trip as a tall photo poster: what, when and how many seats, on the picture. */
export function TripPoster({ trip }: { trip: TripListItem }) {
  const when = dateBlock(trip.startDate, trip.endDate);
  const badge = trip.interestOpen && trip.status === "DRAFT" ? "Interest open" : STATUS_LABEL[trip.status];
  const seats = showsSeats(trip.status, trip.registered) ? seatSummary(trip.registered, trip.maxCapacity, trip.confirmed) : null;
  return (
    <Link href={tripPath(trip)} className={s.poster}>
      {trip.cover ? (
        // eslint-disable-next-line @next/next/no-img-element -- resized by our photo proxy
        <img src={trip.cover.src[960]} alt="" loading="lazy" decoding="async" />
      ) : (
        <ContourField className="absolute inset-0 opacity-80" />
      )}
      <div className={s.posterText}>
        <b>
          {badge} · {when.days} {when.label}
        </b>
        <h3>{trip.title}</h3>
        <p>
          {trip.location} · {tripTypeLabel(trip.kind, trip.startDate, trip.endDate).toLowerCase()}
          {seats ? ` · ${seats.left ? `${seats.left} seats left` : "waitlist"}` : ""}
        </p>
      </div>
    </Link>
  );
}

/** A journey with interest open and no dates yet, as a poster. */
export function JourneyPoster({ journey }: { journey: JourneyTeaser }) {
  return (
    <Link href={journey.href} className={s.poster}>
      {/* eslint-disable-next-line @next/next/no-img-element -- remote cover photograph */}
      <img src={journey.images[0]} alt="" loading="lazy" decoding="async" />
      <div className={s.posterText}>
        <b>Interest open · {journey.dates}</b>
        <h3>{journey.title}</h3>
        <p>{journey.location}</p>
      </div>
    </Link>
  );
}
