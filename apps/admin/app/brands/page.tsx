import { prisma } from "@aquacare/db";
import { AdminPageShell, AdminTableSkeleton } from "@/components/admin-page-shell";
import { BrandsManager } from "@/components/brands-manager";
import { requireStaffOrAdmin } from "@/lib/auth";

async function BrandsContent() {
  await requireStaffOrAdmin();
  const brands = await prisma.brand.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
  });

  return <BrandsManager initialBrands={brands} />;
}

export default function BrandsPage() {
  return (
    <AdminPageShell skeleton={<AdminTableSkeleton />}>
      <BrandsContent />
    </AdminPageShell>
  );
}
