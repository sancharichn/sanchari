import { prisma } from "@/lib/prisma";
import { calendarUploadSrc } from "@/lib/calendar-upload";
import { RemoveCalendarUpload } from "@/components/admin/remove-calendar-upload";

export const dynamic = "force-dynamic";

/** Photos members shared for everyone's calendar; organisers can take any of them down. */
export default async function CalendarPhotosPage() {
  const uploads = await prisma.calendarUpload.findMany({
    orderBy: { createdAt: "desc" },
    take: 300,
    select: { id: true, createdAt: true, width: true, height: true, uploadedBy: { select: { name: true, email: true } } },
  });
  return (
    <main id="main" className="container py-10 md:py-14">
      <p className="text-sm text-signal">Calendar</p>
      <h1 className="text-3xl font-bold">Members&apos; calendar photos</h1>
      <p className="mt-2 max-w-2xl text-sm text-lichen">
        Photos members shared from the calendar page. Everyone making a Sanchari calendar can pick them, so take down
        anything that isn&apos;t a trip or nature photo, or that someone in it hasn&apos;t agreed to.
      </p>
      {uploads.length ? (
        <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {uploads.map((u) => (
            <li key={u.id} className="overflow-hidden rounded-panel border border-ridge bg-basalt">
              {/* eslint-disable-next-line @next/next/no-img-element -- our own upload route */}
              <img src={calendarUploadSrc(u.id, "thumb")} alt="" loading="lazy" className="aspect-[3/4] w-full object-cover" />
              <div className="grid gap-2 p-3 text-xs text-lichen">
                <p className="truncate text-mist">{u.uploadedBy.name ?? u.uploadedBy.email}</p>
                <p>{u.createdAt.toLocaleDateString("en-IN", { dateStyle: "medium" })} · {u.width}×{u.height}</p>
                <RemoveCalendarUpload id={u.id} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8 rounded-panel border border-dashed border-ridge p-6 text-lichen">No photos shared yet.</p>
      )}
    </main>
  );
}
