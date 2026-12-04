import { prisma } from "@aquacare/db";
import { AdminCardsSkeleton, AdminPageShell } from "@/components/admin/admin-page-shell";
import { OffersManager } from "@/components/admin/offers-manager";
import { requireStaffOrAdmin } from "@/lib/admin-auth";

async function loadOffersPageData() {
  const serverNowMs = Date.now();
  const [offers, coupons, brands, categories, products] = await Promise.all([
    prisma.offer.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.coupon.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.brand.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.category.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.product.findMany({ select: { id: true, name: true, sku: true }, orderBy: { name: "asc" } }),
  ]);
  return { serverNowMs, offers, coupons, brands, categories, products };
}

async function OffersContent() {
  await requireStaffOrAdmin();
  const { serverNowMs, offers, coupons, brands, categories, products } =
    await loadOffersPageData();

  return (
    <OffersManager
      serverNowMs={serverNowMs}
      brands={brands}
      categories={categories}
      products={products}
      initialOffers={offers.map((o) => ({
        ...o,
        discountValue: Number(o.discountValue),
        startsAt: o.startsAt.toISOString(),
        endsAt: o.endsAt.toISOString(),
      }))}
      initialCoupons={coupons.map((c) => ({
        ...c,
        discountValue: Number(c.discountValue),
        minCartValue: c.minCartValue ? Number(c.minCartValue) : null,
        maxDiscount: c.maxDiscount ? Number(c.maxDiscount) : null,
        startsAt: c.startsAt.toISOString(),
        endsAt: c.endsAt.toISOString(),
      }))}
    />
  );
}

export default function OffersPage() {
  return (
    <AdminPageShell skeleton={<AdminCardsSkeleton />}>
      <OffersContent />
    </AdminPageShell>
  );
}
