import { Suspense } from "react";
import { prisma } from "@aquacare/db";
import { Skeleton } from "@aquacare/ui/components/ui/skeleton";
import { AdminShell } from "@/components/admin-shell";
import { CategoriesManager } from "@/components/categories-manager";
import { requireStaffOrAdmin } from "@/lib/auth";

async function CategoriesContent() {
  const user = await requireStaffOrAdmin();
  const categories = await prisma.category.findMany({
    include: {
      parent: { select: { id: true, name: true } },
      attributes: { orderBy: { displayOrder: "asc" } },
      _count: { select: { products: true, children: true } },
    },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
  });

  return (
    <AdminShell user={user}>
      <CategoriesManager initialCategories={categories} />
    </AdminShell>
  );
}

export default function CategoriesPage() {
  return (
    <Suspense fallback={<div className="p-8"><Skeleton className="h-64 w-full" /></div>}>
      <CategoriesContent />
    </Suspense>
  );
}
