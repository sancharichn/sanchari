import { notFound } from "next/navigation";
import { HomeOpening } from "@/components/home/home-opening";
import homeStyles from "@/components/home/home.module.css";
import { AlbumTile } from "@/components/home/album-tile";
import { QuoteCard } from "@/components/home/quote-card";
import { Rail } from "@/components/home/rail";
import { JourneyPoster, TripPoster } from "@/components/home/trip-poster";
import { FEATURED_JOURNEYS } from "@/lib/featured-journeys";
import { HomeQuestions } from "@/components/site/home-questions";
import { HowToJoin } from "@/components/site/how-to-join";
import { HowWeTravel } from "@/components/site/how-we-travel";
import type { TripListItem } from "@/lib/queries";
import { PersonalTrail } from "@/components/site/personal-trail";
import { TodayStrip } from "@/components/home/today-strip";

export default function HomePreview() {
  if (process.env.NODE_ENV === "production") notFound();
  const photo = { id: "preview-camp", alt: "Camping beneath the stars", src: { 480: "/covers/jawadhu-hills-camp.jpg", 960: "/covers/jawadhu-hills-camp.jpg", 1600: "/covers/jawadhu-hills-camp.jpg" }, width: null, height: null };
  const trip: TripListItem = { id: "preview-trip", slug: "camping-in-the-jawadhu-hills", title: "Camping in the Jawadhu Hills", location: "Jawadhu Hills", transportMode: "VAN_BUS", startDate: new Date("2026-11-14T00:00:00+05:30"), endDate: new Date("2026-11-15T00:00:00+05:30"), status: "OPEN", kind: "STAY_BACK", cover: photo, interestOpen: false, maxCapacity: 30, budgetEst: null, adultBudgetEst: null, childBudgetEst: null, under5BudgetEst: null, registered: 12, confirmed: 12 };
  return <main id="main" className={homeStyles.home}>
    <p className="container py-3 text-xs text-lichen">Local design preview · sample availability and albums</p>
    <HomeOpening slides={[{ id: "p59", src: "/calendar/photos/59.jpg", alt: "", headline: "Travel with nature." }, { id: photo.id, src: photo.src[1600], alt: photo.alt, headline: "Journeys are better together." }]} signedIn={false} members={148} tripsTogether={23} photoCount={86} whatsappUrl="https://chat.whatsapp.com/preview" />
    <TodayStrip dateLabel="Friday, 18 December" photo={{ src: "/calendar/photos/33.jpg", alt: "", album: "Skandhagiri sunrise trek", href: "/gallery" }} next={{ title: "Chennai community meetup", location: "Besant Nagar", startDate: new Date(Date.now() + 23 * 86400000 + 5 * 3600000), href: "#", going: 14, seatsLeft: 6, names: ["Ammu", "Prasad", "Harsh", "Divya", "Sneha"] }} week={[{ kind: "open", text: "Registrations opened: Kolli Hills trek", href: "#" }, { kind: "proposal", text: "Anu proposed Kodaikanal for March", href: "#" }, { kind: "talk", text: "7 new comments in the trip planner", href: "#" }, { kind: "feedback", text: "4 members shared trip feedback", href: "#" }]} />
    <Rail id="coming-up" title="Coming up" href="/trips" linkLabel="All trips">{[<TripPoster key="a" trip={trip} />, <TripPoster key="b" trip={{ ...trip, id: "preview-meetup", slug: "meetup", title: "Chennai community meetup", kind: "MEETUP", cover: { ...photo, src: { 480: "/calendar/photos/19.jpg", 960: "/calendar/photos/19.jpg", 1600: "/calendar/photos/19.jpg" } }, startDate: new Date("2027-01-10T00:00:00+05:30"), endDate: new Date("2027-01-10T00:00:00+05:30"), registered: 8, confirmed: 8 }} />, <JourneyPoster key="c" journey={{ ...FEATURED_JOURNEYS[0], images: ["/calendar/photos/53.jpg"] }} />]}</Rail>
    <PersonalTrail name="Mathew Jose" preferences={{ preferredTripKinds: ["STAY_BACK", "TREK"], travelPace: "BALANCED", homeArea: "Velachery", personalizationUpdatedAt: new Date() }} recommendation={trip} />
    
    <div className={`glass-panel ${homeStyles.textPanel}`}><HowToJoin whatsappUrl="https://chat.whatsapp.com/preview" /></div>
    <div className={`glass-panel ${homeStyles.textPanel}`}><HowWeTravel /></div>
    <Rail id="trail" title="From the trail" href="/gallery" linkLabel="Gallery">{([[33, "Skandhagiri"], [9, "Banasura"], [8, "Wayanad"], [45, "Mahabalipuram"], [59, "Ooty Parsons Valley"]] as const).map(([n, name]) => { const src = `/calendar/photos/${String(n).padStart(2, "0")}.jpg`; return <AlbumTile key={name} album={{ id: name, name, images: Array.from({ length: 12 }, (_, i) => ({ ...photo, id: `${name}${i}`, src: { 480: src, 960: src, 1600: src } })) }} />; })}</Rail>
    <Rail id="members-say" title="What members say" href="/feedback" linkLabel="All feedback">{[
      { id: "q1", rating: 5, comment: "When it comes to Sanchari, it's always about how we make each other feel. The bond is like we have known each other for ages, even though this is the first time meeting someone.", createdAt: new Date(), user: { name: null }, writer: "A traveller", trip: { id: "t1", title: "Ponnona Sancharam 2K26" } },
      { id: "q2", rating: 5, comment: "Loved all - fun games, camp fire, barbecue...trekking!!", createdAt: new Date(), user: { name: "Prasad K" }, trip: { id: "t2", title: "Camping in the Jawadhu Hills" } },
      { id: "q3", rating: 5, comment: "The ambiance was excellent, the games were organized very well.", createdAt: new Date(), user: { name: "Harsh" }, trip: { id: "t1", title: "Ponnona Sancharam 2K26" } },
    ].map((item) => <QuoteCard key={item.id} item={item} />)}</Rail>
    <div className={`glass-panel ${homeStyles.textPanel}`}><HomeQuestions /></div>
  </main>;
}
