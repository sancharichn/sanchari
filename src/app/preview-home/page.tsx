import { notFound } from "next/navigation";
import { HomeOpening } from "@/components/home/home-opening";
import homeStyles from "@/components/home/home.module.css";
import { PhotoStrip } from "@/components/gallery/photo-strip";
import { Rail } from "@/components/home/rail";
import { JourneyPoster, TripPoster } from "@/components/home/trip-poster";
import { FEATURED_JOURNEYS } from "@/lib/featured-journeys";
import { HowToJoin } from "@/components/site/how-to-join";
import { HowWeTravel } from "@/components/site/how-we-travel";
import type { TripListItem } from "@/lib/queries";
import { PersonalTrail } from "@/components/site/personal-trail";

export default function HomePreview() {
  if (process.env.NODE_ENV === "production") notFound();
  const photo = { id: "preview-camp", alt: "Camping beneath the stars", src: { 480: "/covers/jawadhu-hills-camp.jpg", 960: "/covers/jawadhu-hills-camp.jpg", 1600: "/covers/jawadhu-hills-camp.jpg" }, width: null, height: null };
  const trip: TripListItem = { id: "preview-trip", slug: "camping-in-the-jawadhu-hills", title: "Camping in the Jawadhu Hills", location: "Jawadhu Hills", transportMode: "VAN_BUS", startDate: new Date("2026-11-14T00:00:00+05:30"), endDate: new Date("2026-11-15T00:00:00+05:30"), status: "OPEN", kind: "STAY_BACK", cover: photo, interestOpen: false, maxCapacity: 30, budgetEst: null, adultBudgetEst: null, childBudgetEst: null, under5BudgetEst: null, registered: 12, confirmed: 12 };
  return <main id="main" className={homeStyles.home}>
    <p className="container py-3 text-xs text-lichen">Local design preview · sample availability and albums</p>
    <HomeOpening slides={[{ id: "p59", src: "/calendar/photos/59.jpg", alt: "", headline: "" }, { id: photo.id, src: photo.src[1600], alt: photo.alt, headline: "" }]} signedIn={false} members={148} tripsTogether={23} photoCount={86} whatsappUrl="https://chat.whatsapp.com/preview" />
    <Rail id="coming-up" title="Coming up" href="/trips" linkLabel="All trips">{[<TripPoster key="a" trip={trip} />, <TripPoster key="b" trip={{ ...trip, id: "preview-meetup", slug: "meetup", title: "Chennai community meetup", kind: "MEETUP", cover: { ...photo, src: { 480: "/calendar/photos/19.jpg", 960: "/calendar/photos/19.jpg", 1600: "/calendar/photos/19.jpg" } }, startDate: new Date("2027-01-10T00:00:00+05:30"), endDate: new Date("2027-01-10T00:00:00+05:30"), registered: 8, confirmed: 8 }} />, <JourneyPoster key="c" journey={{ ...FEATURED_JOURNEYS[0], images: ["/calendar/photos/53.jpg"] }} />]}</Rail>
    <PersonalTrail name="Mathew Jose" preferences={{ preferredTripKinds: ["STAY_BACK", "TREK"], travelPace: "BALANCED", homeArea: "Velachery", personalizationUpdatedAt: new Date() }} recommendation={trip} />
    <HowToJoin whatsappUrl="https://chat.whatsapp.com/preview" /><HowWeTravel />
    <PhotoStrip photos={[photo]} stories={[{ name: "Jawadhu Hills · sample album", image: photo }, { name: "Community journeys · sample album", image: { ...photo, id: "preview-second" } }]} />
  </main>;
}
