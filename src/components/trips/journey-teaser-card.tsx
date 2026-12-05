import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { JourneyTeaser } from "@/lib/featured-journeys";

/** A journey with interest open but no dates yet, shown like a trip card. */
export function JourneyTeaserCard({ journey }: { journey: JourneyTeaser }) {
  return (
    <Link
      href={journey.href}
      className="trip-card group flex h-full flex-col overflow-hidden rounded-panel border border-ridge bg-basalt transition-colors hover:border-signal/60"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-night">
        {/* eslint-disable-next-line @next/next/no-img-element -- remote cover photograph */}
        <img
          src={journey.images[0]}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/30" />
        <span className="absolute left-4 top-4 rounded-full border border-signal/70 bg-black/60 px-3 py-1 text-xs font-bold uppercase tracking-wider text-signal backdrop-blur-sm">
          Interest open
        </span>
        <p className="absolute bottom-4 left-4 text-sm font-semibold text-mist">{journey.dates}</p>
        <span className="trip-card-open absolute bottom-4 right-4 inline-flex size-10 items-center justify-center rounded-full border border-white/35 bg-black/30 text-mist backdrop-blur-md">
          <ArrowUpRight className="size-5" />
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="stretch-semiwide text-xl font-bold leading-snug text-mist transition-colors group-hover:text-signal">
          {journey.title}
        </h3>
        <p className="text-sm text-lichen">{journey.location}</p>
        <span className="mt-auto pt-2 text-sm font-semibold text-signal">Register your interest</span>
      </div>
    </Link>
  );
}
