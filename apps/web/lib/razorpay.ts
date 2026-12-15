import {
  OrderStatus,
  PaymentStatus,
  prisma,
  recordStockMovement,
  sendOrderPaidEmail,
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
  const { order, shouldSendEmail } = await prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUniqueOrThrow({
      where: { id: options.orderId },
      include: { items: true, user: { select: { name: true, email: true } } },
    });

    if (existing.paymentStatus === PaymentStatus.PAID) {
      return { order: existing, shouldSendEmail: false };
    }

    const claim = await tx.order.updateMany({
      where: { id: existing.id, paymentStatus: { not: PaymentStatus.PAID } },
      data: {
        paymentStatus: PaymentStatus.PAID,
        status: OrderStatus.CONFIRMED,
      },
    });
    if (claim.count === 0) {
      return { order: existing, shouldSendEmail: false };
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

    await tx.orderStatusHistory.create({
      data: {
        orderId: existing.id,
        status: OrderStatus.CONFIRMED,
        note: `Payment verified (${options.razorpayPaymentId})`,
      },
    });

    const updated = await tx.order.findUniqueOrThrow({
      where: { id: existing.id },
      include: { items: true, user: { select: { name: true, email: true } } },
    });

    if (options.cartId) {
      await tx.cartItem.deleteMany({ where: { cartId: options.cartId } });
    } else if (existing.userId) {
      await tx.cartItem.deleteMany({ where: { cart: { userId: existing.userId } } });
    }

    return { order: updated, shouldSendEmail: true };
  });

  if (shouldSendEmail) {
    await sendOrderPaidEmail(order, options.razorpayPaymentId);
  }

  return order;
}

/**
 * Checks the database for an order's current payment status (updated by the
 * Razorpay webhook) without mutating order/payment status.
 */
export async function reconcileRazorpayPayment(
  orderId: string,
  cartId?: string | null
): Promise<{ reconciled: boolean; failed?: boolean; orderNumber?: string }> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { orderNumber: true, paymentStatus: true, userId: true },
  });
  if (!order) return { reconciled: false };

  if (order.paymentStatus === PaymentStatus.PAID) {
    if (cartId) {
      await prisma.cartItem.deleteMany({ where: { cartId } }).catch(() => {});
    } else if (order.userId) {
      await prisma.cartItem.deleteMany({ where: { cart: { userId: order.userId } } }).catch(() => {});
    }
    return { reconciled: true, orderNumber: order.orderNumber };
  }

  if (order.paymentStatus === PaymentStatus.FAILED) {
    return { reconciled: false, failed: true, orderNumber: order.orderNumber };
  }

  return { reconciled: false };
}
