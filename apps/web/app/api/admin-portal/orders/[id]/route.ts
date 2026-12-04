import { z } from "zod";
import {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  prisma,
  recordStockMovement,
  releaseCouponUsage,
  releaseOrderReservation,
  sendOrderPaidEmail,
  sendOrderStatusEmail,
  StockMovementType,
} from "@aquacare/db";
import { logAdminAudit, requireApiStaffOrAdmin } from "@/lib/admin-auth";

const updateOrderSchema = z.object({
  status: z.nativeEnum(OrderStatus).optional(),
  paymentStatus: z.nativeEnum(PaymentStatus).optional(),
  trackingNumber: z.string().optional().nullable(),
  courierName: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  note: z.string().optional(),
  refundAmount: z.coerce.number().positive().optional(),
  refundReference: z.string().max(120).optional().nullable(),
  restockItems: z
    .array(
      z.object({
        itemId: z.string().min(1),
        quantity: z.coerce.number().int().min(0),
      })
    )
    .optional(),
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
    const isUnpaidPendingRazorpayCancel =
      nextStatus === OrderStatus.CANCELLED &&
      existing.status === OrderStatus.PENDING &&
      existing.paymentMethod === PaymentMethod.RAZORPAY &&
      existing.paymentStatus !== PaymentStatus.PAID;

    let releasedUnpaid = false;
    if (isUnpaidPendingRazorpayCancel) {
      releasedUnpaid = await releaseOrderReservation(tx, {
        orderId: id,
        reason: parsed.data.note || `Unpaid order ${existing.orderNumber} cancelled`,
        markPaymentFailed: !parsed.data.paymentStatus,
        createdById: user.id,
      });
    } else {
      const isRestockStatus =
        nextStatus &&
        (nextStatus === OrderStatus.CANCELLED ||
          nextStatus === OrderStatus.RETURNED ||
          nextStatus === OrderStatus.REFUNDED) &&
        existing.status !== OrderStatus.CANCELLED &&
        existing.status !== OrderStatus.RETURNED &&
        existing.status !== OrderStatus.REFUNDED;

      if (isRestockStatus) {
        const restockMap = parsed.data.restockItems
          ? new Map(parsed.data.restockItems.map((r) => [r.itemId, r.quantity]))
          : null;

        for (const item of existing.items) {
          const qtyToRestock = restockMap
            ? Math.min(item.quantity, restockMap.get(item.id) ?? 0)
            : item.quantity;
          if (qtyToRestock <= 0) continue;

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
              quantity: qtyToRestock,
              reason: `Order ${existing.orderNumber} marked ${nextStatus}`,
              referenceId: existing.id,
              createdById: user.id,
            });
          }
        }
      }
    }

    if (existing.couponCode) {
      const shouldReleaseCoupon = releasedUnpaid
        ? existing.paymentStatus !== PaymentStatus.FAILED
        : (nextStatus === OrderStatus.CANCELLED &&
            existing.status !== OrderStatus.CANCELLED &&
            existing.paymentStatus !== PaymentStatus.FAILED) ||
          (parsed.data.paymentStatus === PaymentStatus.FAILED &&
            existing.paymentStatus !== PaymentStatus.FAILED &&
            existing.status !== OrderStatus.CANCELLED);

      if (shouldReleaseCoupon) {
        await releaseCouponUsage(tx, existing.couponCode);
      }
    }

    const currentGrandTotal = Number(existing.grandTotal);
    const appliedRefund =
      parsed.data.refundAmount !== undefined
        ? Math.min(currentGrandTotal, parsed.data.refundAmount)
        : 0;
    const nextGrandTotal =
      parsed.data.refundAmount !== undefined
        ? Math.max(0, Number((currentGrandTotal - appliedRefund).toFixed(2)))
        : undefined;

    const refundTimelineNote =
      parsed.data.refundAmount !== undefined
        ? `Manual refund of ₹${appliedRefund}${
            parsed.data.refundReference ? ` (Ref: ${parsed.data.refundReference})` : ""
          }${parsed.data.note ? ` — ${parsed.data.note}` : ""}`
        : parsed.data.note;

    const updated = await tx.order.update({
      where: { id },
      data: {
        ...(!releasedUnpaid && parsed.data.status ? { status: parsed.data.status } : {}),
        ...(parsed.data.paymentStatus ? { paymentStatus: parsed.data.paymentStatus } : {}),
        ...(nextGrandTotal !== undefined ? { grandTotal: nextGrandTotal } : {}),
        ...(parsed.data.trackingNumber !== undefined
          ? { trackingNumber: parsed.data.trackingNumber }
          : {}),
        ...(parsed.data.courierName !== undefined
          ? { courierName: parsed.data.courierName }
          : {}),
        ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
      },
      include: { items: true, user: { select: { name: true, email: true } } },
    });

    if (!releasedUnpaid && parsed.data.status && parsed.data.status !== existing.status) {
      await tx.orderStatusHistory.create({
        data: {
          orderId: id,
          status: parsed.data.status,
          note:
            refundTimelineNote ||
            `Status changed from ${existing.status} to ${parsed.data.status}`,
          changedById: user.id,
        },
      });
    }

    if (parsed.data.paymentStatus === PaymentStatus.REFUNDED) {
      await tx.payment.updateMany({
        where: { orderId: id },
        data: {
          status: PaymentStatus.REFUNDED,
          ...(nextGrandTotal !== undefined ? { amount: nextGrandTotal } : {}),
        },
      });
    } else if (parsed.data.paymentStatus === PaymentStatus.PAID) {
      await tx.payment.updateMany({
        where: { orderId: id },
        data: { status: PaymentStatus.PAID },
      });
    }

    return {
      updated,
      becamePaid:
        existing.paymentStatus !== PaymentStatus.PAID &&
        parsed.data.paymentStatus === PaymentStatus.PAID,
      statusChangedTo: updated.status !== existing.status ? updated.status : null,
      emailNote: refundTimelineNote || parsed.data.note,
    };
  });

  if (result.becamePaid) {
    await sendOrderPaidEmail(result.updated);
  }

  if (result.statusChangedTo) {
    const companySetting = await prisma.siteSetting.findUnique({
      where: { key: "company" },
      select: { value: true },
    });
    const companyVal = (companySetting?.value || {}) as Record<string, string>;
    await sendOrderStatusEmail(result.updated, result.statusChangedTo, {
      note: result.emailNote,
      supportPhone: companyVal.phonePrimary || "+91-7810002366",
    });
  }

  await logAdminAudit({
    userId: user.id,
    action: "UPDATE_ORDER",
    entityType: "Order",
    entityId: id,
    details: parsed.data,
  });

  return Response.json({ order: result.updated });
}
