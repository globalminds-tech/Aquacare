import { Suspense } from "react";
import { prisma } from "@aquacare/db";
import { Skeleton } from "@aquacare/ui/components/ui/skeleton";
import { AdminShell } from "@/components/admin-shell";
import { BrandsManager } from "@/components/brands-manager";
import { requireStaffOrAdmin } from "@/lib/auth";

async function BrandsContent() {
  const user = await requireStaffOrAdmin();
  const brands = await prisma.brand.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
  });

  return (
    <AdminShell user={user}>
      <BrandsManager initialBrands={brands} />
    </AdminShell>
  );
}

export default function BrandsPage() {
  return (
    <Suspense fallback={<div className="p-8"><Skeleton className="h-64 w-full" /></div>}>
      <BrandsContent />
    </Suspense>
  );
}
