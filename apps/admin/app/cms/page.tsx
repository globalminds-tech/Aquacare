import { Suspense } from "react";
import { prisma, ProductStatus } from "@aquacare/db";
import { Skeleton } from "@aquacare/ui/components/ui/skeleton";
import { AdminShell } from "@/components/admin-shell";
import { CmsManager } from "@/components/cms-manager";
import { requireStaffOrAdmin } from "@/lib/auth";

async function CmsContent() {
  const user = await requireStaffOrAdmin();
  const [banners, testimonials, pages, faqs, brands, categories, products] = await Promise.all([
    prisma.banner.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    prisma.testimonial.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.cmsPage.findMany({ where: { slug: { not: "about" } }, orderBy: { slug: "asc" } }),
    prisma.faqItem.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.brand.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    prisma.product.findMany({
      where: { status: ProductStatus.PUBLISHED },
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true, brand: { select: { name: true } } },
    }),
  ]);

  return (
    <AdminShell user={user}>
      <CmsManager
        initialBanners={banners}
        initialTestimonials={testimonials}
        initialPages={pages}
        initialFaqs={faqs}
        brands={brands}
        categories={categories}
        products={products}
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
