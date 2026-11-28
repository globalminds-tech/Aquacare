import { Suspense } from "react";
import { prisma } from "@aquacare/db";
import { Skeleton } from "@aquacare/ui/components/ui/skeleton";
import { AdminShell } from "@/components/admin-shell";
import { OffersManager } from "@/components/offers-manager";
import { requireStaffOrAdmin } from "@/lib/auth";

async function OffersContent() {
  const user = await requireStaffOrAdmin();
  const [offers, coupons, brands, categories, products] = await Promise.all([
    prisma.offer.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.coupon.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.brand.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.category.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.product.findMany({ select: { id: true, name: true, sku: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <AdminShell user={user}>
      <OffersManager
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
          endsAt: c.endsAt.toISOString(),
        }))}
      />
    </AdminShell>
  );
}

export default function OffersPage() {
  return (
    <Suspense fallback={<div className="p-8"><Skeleton className="h-64 w-full" /></div>}>
      <OffersContent />
    </Suspense>
  );
}
