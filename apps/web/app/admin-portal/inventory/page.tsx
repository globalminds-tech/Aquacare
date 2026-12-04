import { prisma } from "@aquacare/db";
import { AdminPageShell, AdminTableSkeleton } from "@/components/admin/admin-page-shell";
import { InventoryManager } from "@/components/admin/inventory-manager";
import { requireStaffOrAdmin } from "@/lib/admin-auth";

async function InventoryContent({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  await requireStaffOrAdmin();
  const sp = await searchParams;
  const [items, movements] = await Promise.all([
    prisma.inventoryItem.findMany({
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
            costPrice: true,
            sellingPrice: true,
            brand: { select: { name: true } },
            category: { select: { name: true } },
          },
        },
        supplier: { select: { id: true, name: true } },
      },
      orderBy: { currentStock: "asc" },
    }),
    prisma.stockMovement.findMany({
      include: {
        inventoryItem: {
          include: { product: { select: { name: true, sku: true } } },
        },
        createdBy: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
  ]);

  return (
    <InventoryManager
      initialFilter={sp.filter || "all"}
      initialItems={items.map((i) => ({
        ...i,
        product: {
          ...i.product,
          costPrice: Number(i.product.costPrice),
          sellingPrice: Number(i.product.sellingPrice),
        },
      }))}
      initialMovements={movements.map((m) => ({
        ...m,
        createdAt: m.createdAt.toISOString(),
      }))}
    />
  );
}

export default function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  return (
    <AdminPageShell skeleton={<AdminTableSkeleton />}>
      <InventoryContent searchParams={searchParams} />
    </AdminPageShell>
  );
}
