import type { Metadata } from "next";
import Link from "next/link";
import { AnnouncementComposer } from "@/components/admin/announcement-composer";
import { ANNOUNCEMENT_AUDIENCE } from "@/lib/announcements";
import { formatDateTime } from "@/lib/format";
import { gmailConfigured } from "@/lib/gmail";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Organiser: announcements" };
export const dynamic = "force-dynamic";

export default async function AdminAnnouncementsPage({ searchParams }: { searchParams: { resume?: string } }) {
  const admin = await requireAdmin();
  const [audience, optedOut, history] = await Promise.all([
    prisma.user.count({ where: ANNOUNCEMENT_AUDIENCE }),
    prisma.user.count({ where: { deletedAt: null, siteNewsOptOut: true } }),
    prisma.announcement.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { sentBy: { select: { name: true } } },
    }),
  ]);
  const unfinished = searchParams.resume
    ? history.find((a) => a.id === searchParams.resume && !a.finishedAt)
    : undefined;
  const resume = unfinished
    ? {
        id: unfinished.id,
        subject: unfinished.subject,
        body: unfinished.body,
        linkPath: unfinished.linkPath ?? "",
        remaining: Math.max(audience - unfinished.sentCount, 1),
      }
    : null;

  return (
    <main id="main" className="container py-10 md:py-14">
      <h1 className="stretch-semiwide text-3xl font-bold">Announcements</h1>
      <p className="measure mt-2 text-lichen">
        Email every member about new trips and changes to the site, like the trip planner.{" "}
        {optedOut ? `${optedOut} member${optedOut === 1 ? " has" : "s have"} turned news emails off.` : ""}
      </p>
      {!gmailConfigured() ? (
        <p role="status" className="mt-4 rounded-panel border border-ember/60 bg-ember/10 p-4 text-sm text-mist">
          Email isn&apos;t set up on this deployment yet. Add GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET and
          GMAIL_REFRESH_TOKEN in Vercel before sending.
        </p>
      ) : null}

      <div className="mt-8">
        <AnnouncementComposer key={resume?.id ?? "new"} audience={audience} adminEmail={admin.email} resume={resume} />
      </div>

      <section aria-labelledby="history-heading" className="mt-16">
        <h2 id="history-heading" className="stretch-semiwide text-xl font-bold">
          Sent before
        </h2>
        {history.length === 0 ? (
          <p className="mt-4 text-mist">Nothing sent yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-lichen">
                <tr className="border-b border-ridge">
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Subject
                  </th>
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Started
                  </th>
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    By
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-semibold">
                    Sent to
                  </th>
                  <th scope="col" className="py-2 font-semibold">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {history.map((a) => (
                  <tr key={a.id} className="border-b border-ridge/60">
                    <td className="py-3 pr-4 text-mist">{a.subject}</td>
                    <td className="py-3 pr-4 text-lichen">{formatDateTime(a.createdAt)}</td>
                    <td className="py-3 pr-4 text-lichen">{a.sentBy?.name ?? "—"}</td>
                    <td className="py-3 pr-4 text-right tabular-nums text-mist">{a.sentCount}</td>
                    <td className="py-3 text-lichen">
                      {a.finishedAt ? (
                        "Finished"
                      ) : (
                        <Link
                          className="text-signal underline underline-offset-4"
                          href={`/admin/announcements?resume=${a.id}`}
                        >
                          Not finished: carry on sending
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
