import { Suspense } from "react";
import { prisma } from "@aquacare/db";
import { Skeleton } from "@aquacare/ui/components/ui/skeleton";
import { AdminShell } from "@/components/admin-shell";
import { InventoryManager } from "@/components/inventory-manager";
import { requireStaffOrAdmin } from "@/lib/auth";

async function InventoryContent({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const user = await requireStaffOrAdmin();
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
    <AdminShell user={user}>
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
    </AdminShell>
  );
}

export default function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8"><Skeleton className="h-64 w-full" /></div>}>
      <InventoryContent searchParams={searchParams} />
    </Suspense>
  );
}
