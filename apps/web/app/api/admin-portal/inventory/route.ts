import { z } from "zod";
import { prisma, recordStockMovement, StockMovementType } from "@aquacare/db";
import { logAdminAudit, requireApiStaffOrAdmin } from "@/lib/admin-auth";

const movementSchema = z.object({
  inventoryItemId: z.string().min(1),
  type: z.nativeEnum(StockMovementType),
  quantity: z.coerce.number().int().refine((n) => n !== 0, "Quantity cannot be 0"),
  reason: z.string().min(2),
  reorderLevel: z.coerce.number().int().min(0).optional(),
});

export async function GET() {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const [items, movements, suppliers] = await Promise.all([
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
      take: 60,
    }),
    prisma.supplier.findMany({ orderBy: { name: "asc" } }),
  ]);

  return Response.json({ items, movements, suppliers });
}

export async function POST(req: Request) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = movementSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message || "Invalid payload" }, { status: 400 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (parsed.data.reorderLevel !== undefined) {
      await tx.inventoryItem.update({
        where: { id: parsed.data.inventoryItemId },
        data: { reorderLevel: parsed.data.reorderLevel },
      });
    }
    return recordStockMovement(tx, {
      inventoryItemId: parsed.data.inventoryItemId,
      type: parsed.data.type,
      quantity: parsed.data.quantity,
      reason: parsed.data.reason,
      createdById: user.id,
    });
  });

  await logAdminAudit({
    userId: user.id,
    action: `STOCK_${parsed.data.type}`,
    entityType: "InventoryItem",
    entityId: parsed.data.inventoryItemId,
    details: { quantity: parsed.data.quantity, reason: parsed.data.reason },
  });

  return Response.json({ item: updated });
}
