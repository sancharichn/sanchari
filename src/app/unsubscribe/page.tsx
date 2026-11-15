import type { Metadata } from "next";
import Link from "next/link";
import { UnsubscribeButton } from "@/components/members/unsubscribe-button";

export const metadata: Metadata = { title: "Stop news emails", robots: { index: false } };

export default function UnsubscribePage({ searchParams }: { searchParams: { u?: string; t?: string } }) {
  const userId = searchParams.u ?? "";
  const token = searchParams.t ?? "";
  return (
    <main id="main" className="container py-14 md:py-20">
      <h1 className="stretch-wide text-4xl font-extrabold leading-none md:text-5xl">Stop news emails</h1>
      <p className="measure mt-5 text-lg text-lichen">
        Sanchari Chennai sometimes emails members about new trips and changes to the site. You can stop those here.
        Emails about trips you&apos;ve registered for, like approvals and briefings, will still reach you.
      </p>
      <div className="mt-8">
        {userId && token ? (
          <UnsubscribeButton userId={userId} token={token} />
        ) : (
          <p className="text-mist">
            This link is incomplete. <Link className="underline underline-offset-4 hover:text-signal" href="/profile">Sign in and use your profile</Link> instead.
          </p>
        )}
      </div>
      <p className="mt-10 text-sm text-lichen">
        Changed your mind later? Turn news emails back on from{" "}
        <Link className="underline underline-offset-4 hover:text-signal" href="/profile">
          your profile
        </Link>
        .
      </p>
    </main>
  );
}
