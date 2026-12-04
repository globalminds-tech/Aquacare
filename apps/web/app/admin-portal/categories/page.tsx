import { prisma } from "@aquacare/db";
import { AdminPageShell, AdminTableSkeleton } from "@/components/admin/admin-page-shell";
import { CategoriesManager } from "@/components/admin/categories-manager";
import { requireStaffOrAdmin } from "@/lib/admin-auth";

async function CategoriesContent() {
  await requireStaffOrAdmin();
  const categories = await prisma.category.findMany({
    include: {
      parent: { select: { id: true, name: true } },
      attributes: { orderBy: { displayOrder: "asc" } },
      _count: { select: { products: true, children: true } },
    },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
  });

  return <CategoriesManager initialCategories={categories} />;
}

export default function CategoriesPage() {
  return (
    <AdminPageShell skeleton={<AdminTableSkeleton />}>
      <CategoriesContent />
    </AdminPageShell>
  );
}
