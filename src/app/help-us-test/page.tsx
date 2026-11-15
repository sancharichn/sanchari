import type { Metadata } from "next";
import Link from "next/link";
import { SiteSurveyForm } from "@/components/members/site-survey-form";
import { buttonVariants } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { getCurrentUserSafe } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Help us test the new site",
  description: "Try the new Sanchari Chennai site and tell us what you want to do here and how trips should be published.",
};

export default async function HelpUsTestPage() {
  const user = await getCurrentUserSafe();
  const saved = user ? await prisma.siteSurveyResponse.findUnique({ where: { userId: user.id } }) : null;

  return (
    <main id="main" className="container py-14 md:py-20">
      <h1 className="stretch-wide text-4xl font-extrabold leading-none md:text-5xl">Help us test the new site</h1>
      <div className="measure mt-5 space-y-3 text-lg text-lichen">
        <p>
          The Sanchari Chennai site is new, and we want it to work the way you do. Have a go first: look through the{" "}
          <Link className="text-mist underline underline-offset-4 hover:text-signal" href="/trips">
            trips
          </Link>
          , propose an idea in the{" "}
          <Link className="text-mist underline underline-offset-4 hover:text-signal" href="/planner">
            trip planner
          </Link>{" "}
          and fill in{" "}
          <Link className="text-mist underline underline-offset-4 hover:text-signal" href="/profile">
            your profile
          </Link>
          . Then answer five quick questions.
        </p>
      </div>

      <div className="mt-12">
        {user ? (
          <SiteSurveyForm
            initial={{
              wants: saved?.wants ?? [],
              wantsOther: saved?.wantsOther ?? "",
              channels: saved?.channels ?? [],
              tripMustShow: saved?.tripMustShow ?? "",
              problems: saved?.problems ?? "",
              ease: saved?.ease ? String(saved.ease) : "",
            }}
          />
        ) : (
          <div className="max-w-xl rounded-panel border border-ridge bg-basalt p-6">
            <p className="text-mist">Sign in with Google first, so we know which member the answers come from.</p>
            <Link href={`/signin?callbackUrl=${encodeURIComponent("/help-us-test")}`} className={buttonVariants({ className: "mt-4" })}>
              Sign in
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
