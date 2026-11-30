import { Suspense } from "react";
import { prisma } from "@aquacare/db";
import { Skeleton } from "@aquacare/ui/components/ui/skeleton";
import { AdminShell } from "@/components/admin-shell";
import { ProductsManager } from "@/components/products-manager";
import { requireStaffOrAdmin } from "@/lib/auth";

async function ProductsContent() {
  const user = await requireStaffOrAdmin();
  const [products, brands, categories] = await Promise.all([
    prisma.product.findMany({
      include: {
        brand: { select: { id: true, name: true, slug: true } },
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: "asc" } },
        inventoryItems: { select: { currentStock: true, reservedStock: true } },
        attributeValues: { select: { attributeId: true, value: true } },
        faqs: { orderBy: { sortOrder: "asc" }, select: { question: true, answer: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.brand.findMany({ select: { id: true, name: true, slug: true }, orderBy: { name: "asc" } }),
    prisma.category.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        attributes: {
          orderBy: { displayOrder: "asc" },
          select: { id: true, name: true, key: true, options: true },
        },
      },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <AdminShell user={user}>
      <ProductsManager
        brands={brands}
        categories={categories}
        initialProducts={products.map((p) => ({
          ...p,
          mrp: Number(p.mrp),
          sellingPrice: Number(p.sellingPrice),
          costPrice: Number(p.costPrice),
          taxPercent: Number(p.taxPercent),
          avgRating: Number(p.avgRating),
        }))}
      />
    </AdminShell>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="p-8"><Skeleton className="h-64 w-full" /></div>}>
      <ProductsContent />
    </Suspense>
  );
}
