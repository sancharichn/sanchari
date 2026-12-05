"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { WhatsAppButton } from "@/components/site/whatsapp-button";
import { RevealNumber } from "@/components/site/reveal-number";
import s from "./home.module.css";

/** One landing photo for the opening slideshow. */
export type HeroSlide = { id: string; src: string; srcSet?: string; alt: string; headline: string; branded?: boolean };

/**
 * The home page opening: the landing photos cross-fade behind one headline, the two main actions and
 * the group's numbers. Short enough on phones that the first row of trips peeks in below.
 */
export function HomeOpening({
  slides,
  signedIn,
  memberName,
  members,
  tripsTogether,
  photoCount,
  whatsappUrl,
}: {
  slides: HeroSlide[];
  signedIn: boolean;
  memberName?: string | null;
  members: number;
  tripsTogether: number;
  photoCount: number;
  whatsappUrl: string | null;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % slides.length), 6000);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);
  const first = memberName?.trim().split(/\s+/)[0];
  const headline = slides[index]?.headline || "Travel with nature.";
  const stats = [
    { label: "members", value: members },
    { label: "trips together", value: tripsTogether },
    { label: "trail photos", value: photoCount },
  ].filter((stat) => stat.value > 0);

  return (
    <section className={s.opening} aria-labelledby="home-title">
      <div className={s.openingPhotos} aria-hidden="true">
        {slides.length ? (
          slides.map((slide, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- signed, resized landing photos
            <img
              key={slide.id}
              src={slide.src}
              srcSet={slide.srcSet}
              sizes="100vw"
              alt=""
              fetchPriority={i === 0 ? "high" : "auto"}
              className={i === index ? s.openingPhotoActive : undefined}
            />
          ))
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- local fallback photograph
          <img src="/covers/jawadhu-hills-camp.jpg" alt="" className={s.openingPhotoActive} />
        )}
      </div>
      <div className={s.openingCopy}>
        {signedIn ? <p className={s.kicker}>Welcome back{first ? `, ${first}` : ""}</p> : null}
        {/* The original rotating lines, one per landing photo. */}
        <h1 id="home-title" key={headline} className={s.headline}>
          {headline}
        </h1>
        <div className={s.actions}>
          <Link href="/trips" className={buttonVariants({ size: "lg", className: "rounded-full" })}>
            Explore trips
          </Link>
          {signedIn ? (
            <Link href="/profile" className={buttonVariants({ variant: "outline", size: "lg", className: "rounded-full" })}>
              My trips
            </Link>
          ) : whatsappUrl ? (
            <WhatsAppButton href={whatsappUrl} label="WhatsApp group" className="h-12 text-base" />
          ) : (
            <Link href="#join" className={buttonVariants({ variant: "outline", size: "lg", className: "rounded-full" })}>
              How to join
            </Link>
          )}
        </div>
        {stats.length ? (
          <dl className={s.stats}>
            {stats.map((stat) => (
              <div key={stat.label}>
                <dt>{stat.label}</dt>
                <dd>
                  <RevealNumber value={stat.value} />
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
      {slides.length > 1 ? (
        <button
          type="button"
          className={s.openingPause}
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Play the photo slideshow" : "Pause the photo slideshow"}
        >
          {paused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
        </button>
      ) : null}
    </section>
  );
}
