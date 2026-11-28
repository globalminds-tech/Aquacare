import { Suspense } from "react";
import { prisma } from "@aquacare/db";
import { Skeleton } from "@aquacare/ui/components/ui/skeleton";
import { AdminShell } from "@/components/admin-shell";
import { ReviewsModerationClient } from "@/components/reviews-client";
import { requireStaffOrAdmin } from "@/lib/auth";

async function ReviewsContent() {
  const user = await requireStaffOrAdmin();
  const reviews = await prisma.review.findMany({
    include: { product: { select: { name: true, sku: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <AdminShell user={user}>
      <ReviewsModerationClient
        initialReviews={reviews.map((r) => ({
          ...r,
          createdAt: r.createdAt.toISOString(),
        }))}
      />
    </AdminShell>
  );
}

export default function ReviewsPage() {
  return (
    <Suspense fallback={<div className="p-8"><Skeleton className="h-64 w-full" /></div>}>
      <ReviewsContent />
    </Suspense>
  );
}
