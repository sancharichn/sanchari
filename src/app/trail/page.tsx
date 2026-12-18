import type { Metadata } from "next";
import { PageOpening } from "@/components/site/page-opening";
import { TrailPassportView } from "@/components/trail/trail-passport-view";
import { requireUser } from "@/lib/session";
import { getNextTrip, getTrailStamps } from "@/lib/trail-queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your trail passport", robots: { index: false } };

/** A member's trail passport: their stamps, the places they've been and the badges they've earned. */
export default async function TrailPage() {
  const user = await requireUser("/trail");
  const [stamps, next] = await Promise.all([getTrailStamps(user.id), getNextTrip(user.id)]);
  return (
    <main id="main">
      <PageOpening kicker="Trail passport" title={`${(user.name ?? "Your").split(" ")[0]}'s trail`} photo={4}>
        <p>Every trip you travel on with Sanchari leaves a stamp here. Collect places, days on the road and badges.</p>
      </PageOpening>
      <div className="container pb-16">
        <TrailPassportView stamps={stamps} next={next} />
      </div>
    </main>
  );
}
