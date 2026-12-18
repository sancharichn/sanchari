/* eslint-disable @next/next/no-img-element -- gallery photos come through our own image proxy */
import Link from "next/link";
import { CalendarPlus, Camera, MessageCircle, Sparkles, Star } from "lucide-react";
import { Countdown } from "@/components/home/countdown";
import type { WeekItem } from "@/lib/today";

const ICON = { proposal: CalendarPlus, talk: MessageCircle, open: Sparkles, feedback: Star } as const;

/** "Today on Sanchari": photo of the day, the next trip's countdown and the week's news. */
export function TodayStrip({
  dateLabel,
  photo,
  next,
  week,
}: {
  dateLabel: string;
  photo: { src: string; alt: string; album: string; href: string } | null;
  next: { title: string; location: string; startDate: Date; href: string; going: number; seatsLeft: number; names: string[] } | null;
  week: WeekItem[];
}) {
  return (
    <section aria-labelledby="today-heading" className="mx-auto mt-10 max-w-[84rem] px-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="today-heading" className="text-[1.4rem] font-extrabold tracking-[-.015em] text-mist md:text-[1.75rem]">
          Today on Sanchari
        </h2>
        <p className="text-sm font-semibold text-lichen">{dateLabel}</p>
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-[1.25fr_1fr_1fr]">
        {photo ? (
          <Link href={photo.href} className="group relative isolate block min-h-64 overflow-hidden rounded-[1.4rem] border border-white/10">
            <img src={photo.src} alt={photo.alt || `A photo from ${photo.album}`} loading="lazy" className="absolute inset-0 -z-10 size-full object-cover transition duration-700 group-hover:scale-105" />
            <span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
            <span className="flex h-full flex-col justify-end p-5">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-signal">
                <Camera className="size-4" aria-hidden="true" /> Photo of the day
              </span>
              <span className="mt-1 text-xl font-bold text-mist">{photo.album}</span>
              <span className="text-sm text-mist/80">A new one every morning</span>
            </span>
          </Link>
        ) : null}

        {next ? (
          <Link href={next.href} className="glass-panel flex flex-col justify-between gap-4 p-5 hover:border-signal/60">
            <span>
              <span className="text-xs font-bold uppercase tracking-[.16em] text-signal">Next trip</span>
              <span className="mt-1 block text-xl font-bold leading-tight text-mist">{next.title}</span>
              <span className="text-sm text-lichen">{next.location}</span>
            </span>
            <Countdown to={next.startDate.toISOString()} />
            <span className="text-sm text-mist">
              {next.names.length ? `${next.names.slice(0, 4).join(", ")}${next.going > next.names.slice(0, 4).length ? ` and ${next.going - next.names.slice(0, 4).length} more` : ""} going` : `${next.going} going`}
              {next.seatsLeft ? <span className="text-signal"> · {next.seatsLeft} seat{next.seatsLeft === 1 ? "" : "s"} left</span> : <span className="text-lichen"> · full, join the waitlist</span>}
            </span>
          </Link>
        ) : null}

        <div className="glass-panel p-5">
          <p className="text-xs font-bold uppercase tracking-[.16em] text-signal">This week</p>
          {week.length ? (
            <ul className="mt-3 grid gap-2.5">
              {week.map((item, i) => {
                const Icon = ICON[item.kind];
                return (
                  <li key={i}>
                    <Link href={item.href} className="flex items-start gap-3 rounded-lg text-sm text-mist hover:text-signal">
                      <Icon className="mt-0.5 size-4 shrink-0 text-signal" aria-hidden="true" />
                      <span>{item.text}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-lichen">
              A quiet week on the trail.{" "}
              <Link href="/planner" className="text-mist underline underline-offset-4">
                Propose a trip
              </Link>{" "}
              and get the group talking.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
