import Link from "next/link";
import { HomeOpening } from "@/components/home/home-opening";
import homeStyles from "@/components/home/home.module.css";
import { PersonalTrail } from "@/components/site/personal-trail";
import { AlbumTile } from "@/components/home/album-tile";
import { HomeQuestions } from "@/components/site/home-questions";
import { HowToJoin } from "@/components/site/how-to-join";
import { HowWeTravel } from "@/components/site/how-we-travel";
import { InstagramStrip } from "@/components/site/instagram-strip";
import { QuoteCard } from "@/components/home/quote-card";
import { Rail } from "@/components/home/rail";
import { JourneyPoster, TripPoster } from "@/components/home/trip-poster";
import { getGallery, getLandingPhotos } from "@/lib/drive";
import { getFeaturedReviews, getGroupNumbers, getRecentFeedback, getUpcomingTrips, reviewToCard } from "@/lib/queries";
import { getCurrentUserSafe } from "@/lib/session";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, whatsappGroupUrl } from "@/lib/site";
import { prisma } from "@/lib/prisma";
import { FEATURED_JOURNEYS } from "@/lib/featured-journeys";
import { TodayStrip } from "@/components/home/today-strip";
import { AppSetup } from "@/components/site/app-setup";
import { nextTripCountdown, photoOfTheDay, thisWeek } from "@/lib/today";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUserSafe();
  const [upcoming, reviews, notes, landingPhotos, albums, preferences, numbers] = await Promise.all([
    getUpcomingTrips(6),
    getFeaturedReviews(6),
    getRecentFeedback(6, 4),
    getLandingPhotos(6),
    getGallery(),
    user ? prisma.user.findUnique({ where: { id: user.id }, select: { preferredTripKinds: true, travelPace: true, homeArea: true, personalizationUpdatedAt: true } }) : null,
    getGroupNumbers(),
  ]);
  const [nextTrip, week] = await Promise.all([nextTripCountdown(Boolean(user)), thisWeek()]);
  const todayLabel = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long" }).format(new Date());
  // Picked quotes from trip feedback first, topped up with well-rated notes.
  const feedback = [...reviews.map((r) => reviewToCard(r)), ...notes].slice(0, 6);
  const preferredKinds = preferences?.preferredTripKinds ?? [];
  const personalisedUpcoming = preferredKinds.length ? [...upcoming].sort((a, b) => Number(preferredKinds.includes(b.kind)) - Number(preferredKinds.includes(a.kind)) || a.startDate.getTime() - b.startDate.getTime()) : upcoming;
  const recommendation = personalisedUpcoming.find((trip) => preferredKinds.includes(trip.kind)) ?? personalisedUpcoming[0] ?? null;
  // Trip albums for the "From the trail" row; loose photos ("Latest") have no album of their own.
  const galleryAlbums = albums.filter((album) => album.id !== "latest" && album.images.length > 0);
  const heroMessages = ["Travel with nature.", "Journeys are better together.", "Find your next trail beyond the city.", "Leave every place better than we found it."];
  const heroSlides = landingPhotos.map((photo, index) => ({ id: photo.id, src: photo.src[1600], srcSet: `${photo.src[960]} 960w, ${photo.src[1600]} 1600w`, alt: photo.alt, headline: heroMessages[index % heroMessages.length], branded: index === 0 }));

  return (
    <main id="main" className={homeStyles.home}>
      <HomeOpening
        slides={heroSlides}
        signedIn={Boolean(user)}
        memberName={user?.name}
        members={numbers.members}
        tripsTogether={numbers.tripsTogether}
        photoCount={albums.reduce((total, album) => total + album.images.length, 0)}
        whatsappUrl={whatsappGroupUrl()}
      />

      <TodayStrip dateLabel={todayLabel} photo={photoOfTheDay(albums)} next={nextTrip} week={week} />
      {user ? <AppSetup variant="banner" /> : null}

      {personalisedUpcoming.length + FEATURED_JOURNEYS.length > 0 ? (
        <Rail id="coming-up" title="Coming up" href="/trips" linkLabel="All trips">
          {[
            ...personalisedUpcoming.map((trip) => <TripPoster key={trip.id} trip={trip} />),
            ...FEATURED_JOURNEYS.map((journey) => <JourneyPoster key={journey.id} journey={journey} />),
          ]}
        </Rail>
      ) : (
        <section className={homeStyles.rail} aria-labelledby="coming-up-heading">
          <header className={homeStyles.railHead}>
            <h2 id="coming-up-heading">Coming up</h2>
          </header>
          <p className={homeStyles.railEmpty}>
            No trips are open right now. New trips are announced on{" "}
            <a className="text-mist underline underline-offset-4" href={INSTAGRAM_URL}>
              Instagram @{INSTAGRAM_HANDLE}
            </a>{" "}
            first.
          </p>
        </section>
      )}

      {user && preferences ? <PersonalTrail name={user.name} preferences={preferences} recommendation={recommendation} /> : null}

      <div className={`glass-panel ${homeStyles.textPanel}`}>
        <HowToJoin whatsappUrl={whatsappGroupUrl()} />
      </div>
      <div className={`glass-panel ${homeStyles.textPanel}`}>
        <HowWeTravel />
      </div>


      {galleryAlbums.length ? (
        <Rail id="trail" title="From the trail" href="/gallery" linkLabel="Gallery">
          {galleryAlbums.map((album) => (
            <AlbumTile key={album.id} album={album} />
          ))}
        </Rail>
      ) : null}

      {user ? (
        <section className={homeStyles.shopStrip} aria-labelledby="shop-heading">
          <div>
            <p className={homeStyles.kicker}>Sanchari goods</p>
            <h2 id="shop-heading">Small things for the trail</h2>
            <p>Key chains, car stickers, caps, seed pens and fridge magnets. Pickup only.</p>
          </div>
          <Link href="/shop" className={homeStyles.railLink}>
            Browse the pickup shop
          </Link>
        </section>
      ) : null}

      {feedback.length ? (
        <Rail id="members-say" title="What members say" href="/feedback" linkLabel="All feedback">
          {feedback.map((item) => (
            <QuoteCard key={item.id} item={item} />
          ))}
        </Rail>
      ) : null}

      <div className={`glass-panel ${homeStyles.textPanel}`}>
        <HomeQuestions />
      </div>
      <div className={`glass-panel ${homeStyles.textPanel}`}>
        <InstagramStrip />
      </div>
    </main>
  );
}
