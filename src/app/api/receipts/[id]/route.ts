import { prisma } from "@/lib/prisma";
import { getAdmin, getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

/** A receipt photo, for organisers and the people travelling on that trip only. */
export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!/^[a-z0-9]{20,40}$/.test(params.id)) return notFound();
  const user = await getCurrentUser();
  if (!user) return notFound();
  const receipt = await prisma.expenseReceipt.findUnique({ where: { id: params.id }, select: { tripId: true, mimeType: true, data: true } });
  if (!receipt) return notFound();
  const allowed =
    Boolean(await getAdmin("finance")) ||
    Boolean(await getAdmin("lead", receipt.tripId)) ||
    Boolean(
      await prisma.tripRegistration.findFirst({
        where: { tripId: receipt.tripId, userId: user.id, approvalStatus: "APPROVED" },
        select: { id: true },
      }),
    );
  if (!allowed) return notFound();
  return new Response(new Uint8Array(receipt.data), {
    headers: {
      "Content-Type": receipt.mimeType,
      "Cache-Control": "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
