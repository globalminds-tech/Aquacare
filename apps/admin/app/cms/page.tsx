import { prisma } from "@aquacare/db";
import { AdminCardsSkeleton, AdminPageShell } from "@/components/admin-page-shell";
import { CmsManager } from "@/components/cms-manager";
import { requireStaffOrAdmin } from "@/lib/auth";

async function CmsContent() {
  await requireStaffOrAdmin();
  const [banners, testimonials, pages, faqs] = await Promise.all([
    prisma.banner.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.testimonial.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.cmsPage.findMany({ orderBy: { slug: "asc" } }),
    prisma.faqItem.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <CmsManager
      initialBanners={banners}
      initialTestimonials={testimonials}
      initialPages={pages}
      initialFaqs={faqs}
    />
  );
}

export default function CmsPage() {
  return (
    <AdminPageShell skeleton={<AdminCardsSkeleton />}>
      <CmsContent />
    </AdminPageShell>
  );
}
