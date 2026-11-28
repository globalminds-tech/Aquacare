import { Suspense } from "react";
import { prisma } from "@aquacare/db";
import { Skeleton } from "@aquacare/ui/components/ui/skeleton";
import { AdminShell } from "@/components/admin-shell";
import { CmsManager } from "@/components/cms-manager";
import { requireStaffOrAdmin } from "@/lib/auth";

async function CmsContent() {
  const user = await requireStaffOrAdmin();
  const [banners, testimonials, pages, faqs] = await Promise.all([
    prisma.banner.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.testimonial.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.cmsPage.findMany({ orderBy: { slug: "asc" } }),
    prisma.faqItem.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <AdminShell user={user}>
      <CmsManager
        initialBanners={banners}
        initialTestimonials={testimonials}
        initialPages={pages}
        initialFaqs={faqs}
      />
    </AdminShell>
  );
}

export default function CmsPage() {
  return (
    <Suspense fallback={<div className="p-8"><Skeleton className="h-64 w-full" /></div>}>
      <CmsContent />
    </Suspense>
  );
}
