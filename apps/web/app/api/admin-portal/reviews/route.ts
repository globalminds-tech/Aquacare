import { z } from "zod";
import { prisma, ReviewStatus } from "@aquacare/db";
import { logAdminAudit, requireApiStaffOrAdmin } from "@/lib/admin-auth";

const reviewActionSchema = z.object({
  id: z.string().min(1),
  status: z.nativeEnum(ReviewStatus),
});

export async function PATCH(req: Request) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = reviewActionSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Invalid payload" }, { status: 400 });

  const updated = await prisma.$transaction(async (tx) => {
    const rev = await tx.review.update({
      where: { id: parsed.data.id },
      data: { status: parsed.data.status },
    });

    const approved = await tx.review.findMany({
      where: { productId: rev.productId, status: ReviewStatus.APPROVED },
      select: { rating: true },
    });

    const reviewCount = approved.length;
    const avgRating =
      reviewCount > 0
        ? approved.reduce((s, r) => s + r.rating, 0) / reviewCount
        : 0;

    await tx.product.update({
      where: { id: rev.productId },
      data: { reviewCount, avgRating },
    });

    return rev;
  });

  await logAdminAudit({
    userId: user.id,
    action: `REVIEW_${parsed.data.status}`,
    entityType: "Review",
    entityId: updated.id,
  });

  return Response.json({ review: updated });
}
