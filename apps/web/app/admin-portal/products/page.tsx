import { prisma } from "@aquacare/db";
import { AdminPageShell, AdminTableSkeleton } from "@/components/admin/admin-page-shell";
import { ProductsManager } from "@/components/admin/products-manager";
import { requireStaffOrAdmin } from "@/lib/admin-auth";

async function ProductsContent() {
  await requireStaffOrAdmin();
  const [products, brands, categories] = await Promise.all([
    prisma.product.findMany({
      include: {
        brand: { select: { id: true, name: true, slug: true } },
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: "asc" } },
        inventoryItems: { select: { currentStock: true, reservedStock: true, reorderLevel: true } },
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
  );
}

export default function ProductsPage() {
  return (
    <AdminPageShell skeleton={<AdminTableSkeleton />}>
      <ProductsContent />
    </AdminPageShell>
  );
}
