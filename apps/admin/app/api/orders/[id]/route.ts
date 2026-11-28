import { z } from "zod";
import {
  OrderStatus,
  PaymentStatus,
  prisma,
  recordStockMovement,
  StockMovementType,
} from "@aquacare/db";
import { logAdminAudit, requireApiStaffOrAdmin } from "@/lib/auth";

const updateOrderSchema = z.object({
  status: z.nativeEnum(OrderStatus).optional(),
  paymentStatus: z.nativeEnum(PaymentStatus).optional(),
  trackingNumber: z.string().optional().nullable(),
  courierName: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  note: z.string().optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = updateOrderSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message || "Invalid payload" }, { status: 400 });
  }

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUniqueOrThrow({
      where: { id },
      include: { items: true },
    });

    const nextStatus = parsed.data.status;
    const isRestockStatus =
      nextStatus &&
      (nextStatus === OrderStatus.CANCELLED ||
        nextStatus === OrderStatus.RETURNED ||
        nextStatus === OrderStatus.REFUNDED) &&
      existing.status !== OrderStatus.CANCELLED &&
      existing.status !== OrderStatus.RETURNED &&
      existing.status !== OrderStatus.REFUNDED;

    if (isRestockStatus) {
      for (const item of existing.items) {
        const inv = await tx.inventoryItem.findFirst({
          where: item.variantId
            ? { variantId: item.variantId }
            : { productId: item.productId, variantId: null },
        });
        if (inv) {
          await recordStockMovement(tx, {
            inventoryItemId: inv.id,
            type:
              nextStatus === OrderStatus.CANCELLED
                ? StockMovementType.CANCELLATION
                : StockMovementType.RETURN,
            quantity: item.quantity,
            reason: `Order ${existing.orderNumber} marked ${nextStatus}`,
            referenceId: existing.id,
            createdById: user.id,
          });
        }
      }
    }

    const updated = await tx.order.update({
      where: { id },
      data: {
        ...(parsed.data.status ? { status: parsed.data.status } : {}),
        ...(parsed.data.paymentStatus ? { paymentStatus: parsed.data.paymentStatus } : {}),
        ...(parsed.data.trackingNumber !== undefined
          ? { trackingNumber: parsed.data.trackingNumber }
          : {}),
        ...(parsed.data.courierName !== undefined
          ? { courierName: parsed.data.courierName }
          : {}),
        ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
      },
    });

    if (parsed.data.status && parsed.data.status !== existing.status) {
      await tx.orderStatusHistory.create({
        data: {
          orderId: id,
          status: parsed.data.status,
          note: parsed.data.note || `Status changed from ${existing.status} to ${parsed.data.status}`,
          changedById: user.id,
        },
      });
    }

    if (parsed.data.paymentStatus === PaymentStatus.REFUNDED) {
      await tx.payment.updateMany({
        where: { orderId: id },
        data: { status: PaymentStatus.REFUNDED },
      });
    } else if (parsed.data.paymentStatus === PaymentStatus.PAID) {
      await tx.payment.updateMany({
        where: { orderId: id },
        data: { status: PaymentStatus.PAID },
      });
    }

    return updated;
  });

  await logAdminAudit({
    userId: user.id,
    action: "UPDATE_ORDER",
    entityType: "Order",
    entityId: id,
    details: parsed.data,
  });

  return Response.json({ order: result });
}
