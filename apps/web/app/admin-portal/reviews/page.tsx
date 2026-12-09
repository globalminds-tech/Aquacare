import { prisma } from "@aquacare/db";
import { classifyTestimonialSection } from "@aquacare/ui/lib/testimonials";
import { AdminPageShell, AdminTableSkeleton } from "@/components/admin/admin-page-shell";
import { ReviewsModerationClient } from "@/components/admin/reviews-client";
import { requireStaffOrAdmin } from "@/lib/admin-auth";

async function ReviewsContent() {
  await requireStaffOrAdmin();
  const [reviews, testimonials] = await Promise.all([
    prisma.review.findMany({
      include: { product: { select: { name: true, sku: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.testimonial.findMany({
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  const initialReviewVideos = testimonials.filter(
    (t) => classifyTestimonialSection(t) === "review_video"
  );

  return (
    <ReviewsModerationClient
      initialReviews={reviews.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
      }))}
      initialReviewVideos={initialReviewVideos.map((v) => ({
        id: v.id,
        platform: v.platform,
        embedUrl: v.embedUrl,
        authorName: v.authorName,
        authorRole: v.authorRole,
        quote: v.quote,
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
