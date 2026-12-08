import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Serves a photo from the calendar's "Members' uploads" album (?size=thumb for the small one). */
export async function GET(request: Request, { params }: { params: { id: string } }) {
  const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!/^[a-z0-9]{20,40}$/.test(params.id)) return notFound();
  const thumb = new URL(request.url).searchParams.get("size") === "thumb";
  const row = await prisma.calendarUpload.findUnique({
    where: { id: params.id },
    select: { mimeType: true, data: !thumb, thumb },
  });
  const bytes = row ? (thumb ? row.thumb : row.data) : null;
  if (!row || !bytes) return notFound();
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": row.mimeType,
      // Removed photos should disappear within a day, so no "immutable".
      "Cache-Control": "public, max-age=86400",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
