import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Serves an uploaded product photo. Each upload gets a new id, so it can be cached for good. */
export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!/^[a-z0-9]{20,40}$/.test(params.id)) return notFound();
  const image = await prisma.shopImage.findUnique({ where: { id: params.id }, select: { mimeType: true, data: true } });
  if (!image) return notFound();
  return new Response(new Uint8Array(image.data), {
    headers: {
      "Content-Type": image.mimeType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
