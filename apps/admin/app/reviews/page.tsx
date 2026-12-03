import { prisma } from "@aquacare/db";
import { AdminPageShell, AdminTableSkeleton } from "@/components/admin-page-shell";
import { ReviewsModerationClient } from "@/components/reviews-client";
import { requireStaffOrAdmin } from "@/lib/auth";

async function ReviewsContent() {
  await requireStaffOrAdmin();
  const reviews = await prisma.review.findMany({
    include: { product: { select: { name: true, sku: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <ReviewsModerationClient
      initialReviews={reviews.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
      }))}
    />
  );
}

export default function ReviewsPage() {
  return (
    <AdminPageShell skeleton={<AdminTableSkeleton />}>
      <ReviewsContent />
    </AdminPageShell>
  );
}
