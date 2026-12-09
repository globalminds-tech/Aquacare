import { prisma, ProductStatus } from "@aquacare/db";
import { AdminCardsSkeleton, AdminPageShell } from "@/components/admin/admin-page-shell";
import { CmsManager } from "@/components/admin/cms-manager";
import { requireStaffOrAdmin } from "@/lib/admin-auth";

async function CmsContent() {
  await requireStaffOrAdmin();
  const [banners, testimonials, pages, faqs, brands, categories, products, guidanceSetting] = await Promise.all([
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
    prisma.siteSetting.findUnique({ where: { key: "expert_guidance" } }),
  ]);

  return (
    <CmsManager
      initialBanners={banners}
      initialTestimonials={testimonials}
      initialPages={pages}
      initialFaqs={faqs}
      initialGuidance={(guidanceSetting?.value as Record<string, string> | undefined) || {}}
      brands={brands}
      categories={categories}
      products={products}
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
