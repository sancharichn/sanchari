import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Serves a published holiday poster (a JPEG), so Instagram can fetch it. */
export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const id = params.id.replace(/\.jpe?g$/, "");
  if (!/^[a-z0-9]{20,40}$/.test(id)) return new Response("Not found", { status: 404 });
  const row = await prisma.posterImage.findUnique({ where: { id }, select: { data: true } });
  if (!row) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(row.data), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'" },
  });
}
