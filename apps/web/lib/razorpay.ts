import {
  OrderStatus,
  PaymentStatus,
  prisma,
  recordStockMovement,
  StockMovementType,
} from "@aquacare/db";

/**
 * Confirms an order after Razorpay payment verification (callback or webhook),
 * converts reserved stock to SALE, updates order/payment status, and optionally
 * clears the active cart. Safe against duplicate calls.
 */
export async function confirmRazorpayOrderPayment(options: {
  orderId: string;
  razorpayPaymentId: string;
  cartId?: string | null;
}) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUniqueOrThrow({
      where: { id: options.orderId },
      include: { items: true },
    });

    if (existing.paymentStatus === PaymentStatus.PAID) {
      return existing;
    }

    for (const item of existing.items) {
      const inv = await tx.inventoryItem.findFirst({
        where: item.variantId
          ? { variantId: item.variantId }
          : { productId: item.productId, variantId: null },
      });
      if (inv) {
        await recordStockMovement(tx, {
          inventoryItemId: inv.id,
          type: StockMovementType.SALE,
          quantity: item.quantity,
          reason: `Razorpay payment confirmed (${existing.orderNumber})`,
          referenceId: existing.id,
        });
      }
      await tx.product.update({
        where: { id: item.productId },
        data: { unitsSoldCount: { increment: item.quantity } },
      });
    }

    await tx.payment.updateMany({
      where: { orderId: existing.id },
      data: {
        providerPaymentId: options.razorpayPaymentId,
        status: PaymentStatus.PAID,
      },
    });

    const updated = await tx.order.update({
      where: { id: existing.id },
      data: {
        paymentStatus: PaymentStatus.PAID,
        status: OrderStatus.CONFIRMED,
        history: {
          create: {
            status: OrderStatus.CONFIRMED,
            note: `Payment verified (${options.razorpayPaymentId})`,
          },
        },
      },
    });

    if (options.cartId) {
      await tx.cartItem.deleteMany({ where: { cartId: options.cartId } });
    }

    return updated;
  });
}
