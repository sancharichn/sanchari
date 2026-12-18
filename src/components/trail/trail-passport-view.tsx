import Link from "next/link";
import { Award, Lock } from "lucide-react";
import { TrailMap } from "@/components/trail/trail-map";
import { TrailStamp } from "@/components/trail/stamp";
import { trailBadges, trailStats, type Stamp } from "@/lib/trail-passport";

/** The passport book: numbers, stamps on cream pages, the map and the badges. */
export function TrailPassportView({ stamps, next }: { stamps: Stamp[]; next: { title: string; href: string; startDate: Date } | null }) {
  const stats = trailStats(stamps);
  const badges = trailBadges(stamps);
  const earned = badges.filter((b) => b.earned).length;
  const daysToNext = next ? Math.max(0, Math.ceil((next.startDate.getTime() - Date.now()) / 86_400_000)) : null;
  return (
    <div className="grid gap-8">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Trips", stats.trips],
          ["Days on the road", stats.days],
          ["Places", stats.places],
          ["Km travelled*", stats.km.toLocaleString("en-IN")],
        ].map(([label, value]) => (
          <div key={label} className="glass-panel p-4">
            <dt className="text-xs font-bold uppercase tracking-[.14em] text-lichen">{label}</dt>
            <dd className="stretch-narrow mt-1 text-4xl font-black tabular-nums text-mist">{value}</dd>
          </div>
        ))}
      </dl>

      {next ? (
        <Link href={next.href} className="glass-panel flex flex-wrap items-center justify-between gap-3 p-5 hover:border-signal/60">
          <span>
            <span className="block text-xs font-bold uppercase tracking-[.16em] text-signal">Your next stamp</span>
            <span className="mt-1 block text-xl font-bold text-mist">{next.title}</span>
          </span>
          <span className="stretch-narrow text-3xl font-black text-signal">{daysToNext === 0 ? "Today" : `${daysToNext} day${daysToNext === 1 ? "" : "s"}`}</span>
        </Link>
      ) : null}

      <section aria-labelledby="stamps-heading" className="passport-paper rounded-[1.6rem] p-5 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="stamps-heading" className="text-2xl font-black text-[#2f2418]">Stamps</h2>
          <p className="text-sm font-semibold text-[#6b5a45]">One for every trip you&apos;ve travelled on</p>
        </div>
        {stamps.length ? (
          <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
            {[...stamps].reverse().map((s, i) => (
              <li key={s.tripId}>
                <Link href={s.href} className="block rounded-xl p-1 transition hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2f5d50]" title={s.title}>
                  <TrailStamp place={s.location} kind={s.kind} date={s.startDate} index={i} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-6 grid place-items-center rounded-2xl border-2 border-dashed border-[#b9a88b] p-10 text-center">
            <p className="text-lg font-bold text-[#2f2418]">Your first stamp is waiting</p>
            <p className="mt-1 max-w-md text-sm text-[#5d4c38]">Come on a trip, and it lands here the day after you&apos;re back, with a badge for your first trail.</p>
            <Link href="/trips" className="mt-4 rounded-full bg-[#2f5d50] px-5 py-2.5 text-sm font-bold text-[#f3ebdd]">
              See upcoming trips
            </Link>
          </div>
        )}
      </section>

      {stamps.some((s) => s.coords) ? (
        <section aria-labelledby="map-heading" className="passport-paper rounded-[1.6rem] p-5 sm:p-8">
          <h2 id="map-heading" className="text-2xl font-black text-[#2f2418]">Where you&apos;ve been</h2>
          <div className="mt-4">
            <TrailMap stamps={stamps} />
          </div>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Places">
            {[...new Set(stamps.map((s) => s.location.split(",")[0].trim()))].map((name) => (
              <li key={name} className="rounded-full border border-[#b9a88b] px-3 py-1 text-xs font-bold text-[#3a2a1c]">
                {name}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="badges-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="badges-heading" className="text-2xl font-black text-mist">Badges</h2>
          <p className="text-sm text-lichen">{earned} of {badges.length} earned</p>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {badges.map((b) => (
            <li key={b.id} className={`glass-panel flex flex-col items-center p-4 text-center ${b.earned ? "" : "opacity-55"}`}>
              <span className={`grid size-14 place-items-center rounded-full border-2 ${b.earned ? "border-signal bg-signal/15 text-signal" : "border-ridge text-lichen"}`}>
                {b.earned ? <Award className="size-7" aria-hidden="true" /> : <Lock className="size-6" aria-hidden="true" />}
              </span>
              <span className="mt-3 font-bold text-mist">{b.label}</span>
              <span className="mt-1 text-xs leading-5 text-lichen">{b.detail}</span>
              {b.progress ? <span className="mt-2 text-xs font-semibold text-signal">{b.progress}</span> : null}
              <span className="sr-only">{b.earned ? "Earned" : "Not earned yet"}</span>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-xs text-lichen">* Straight-line distance from Chennai and back, for each trip whose place we could find.</p>
    </div>
  );
}
