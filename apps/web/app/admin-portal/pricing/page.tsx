import { prisma } from "@aquacare/db";
import { AdminPageShell, AdminTableSkeleton } from "@/components/admin/admin-page-shell";
import { PricingManager } from "@/components/admin/pricing-manager";
import { requireStaffOrAdmin } from "@/lib/admin-auth";

async function PricingContent() {
  await requireStaffOrAdmin();
  const [products, history, brands, categories] = await Promise.all([
    prisma.product.findMany({
      select: {
        id: true,
        sku: true,
        name: true,
        mrp: true,
        sellingPrice: true,
        costPrice: true,
        taxPercent: true,
        brand: { select: { id: true, name: true } },
        category: { select: { id: true, name: true } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.priceHistory.findMany({
      include: {
        product: { select: { name: true, sku: true } },
        changedBy: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.brand.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.category.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <PricingManager
      initialProducts={products.map((p) => ({
        ...p,
        mrp: Number(p.mrp),
        sellingPrice: Number(p.sellingPrice),
        costPrice: Number(p.costPrice),
        taxPercent: Number(p.taxPercent),
      }))}
      initialHistory={history.map((h) => ({
        ...h,
        oldMrp: Number(h.oldMrp),
        newMrp: Number(h.newMrp),
        oldSellingPrice: Number(h.oldSellingPrice),
        newSellingPrice: Number(h.newSellingPrice),
        createdAt: h.createdAt.toISOString(),
      }))}
      brands={brands}
      categories={categories}
    />
  );
}

export default function PricingPage() {
  return (
    <AdminPageShell skeleton={<AdminTableSkeleton />}>
      <PricingContent />
    </AdminPageShell>
  );
}
