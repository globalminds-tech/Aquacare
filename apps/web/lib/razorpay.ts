import {
  OrderStatus,
  PaymentMethod,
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
 * Checks Razorpay directly for an order whose payment is still PENDING in DB
 * (e.g., if popup callback was interrupted or webhook couldn't reach localhost)
 * and confirms it if Razorpay already captured the payment.
 */
export async function reconcileRazorpayPayment(
  orderId: string,
  cartId?: string | null
): Promise<{ reconciled: boolean; orderNumber?: string }> {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return { reconciled: false };

  const payment = await prisma.payment.findFirst({
    where: {
      orderId,
      provider: PaymentMethod.RAZORPAY,
      status: PaymentStatus.PENDING,
    },
    orderBy: { createdAt: "desc" },
  });

  if (!payment?.providerOrderId || payment.providerOrderId.startsWith("order_test_")) {
    return { reconciled: false };
  }

  try {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const res = await fetch(
      `https://api.razorpay.com/v1/orders/${encodeURIComponent(payment.providerOrderId)}/payments`,
      {
        headers: { Authorization: `Basic ${auth}` },
        signal: AbortSignal.timeout(6000),
      }
    );
    if (!res.ok) return { reconciled: false };

    const data = (await res.json()) as {
      items?: Array<{ id?: string; status?: string; captured?: boolean }>;
    };
    const captured = data.items?.find(
      (it) => it.id && (it.status === "captured" || it.captured === true)
    );
    if (!captured?.id) return { reconciled: false };

    const confirmed = await confirmRazorpayOrderPayment({
      orderId,
      razorpayPaymentId: captured.id,
      cartId,
    });
    return { reconciled: true, orderNumber: confirmed.orderNumber };
  } catch (err) {
    console.error("[razorpay] Reconcile check failed:", err);
    return { reconciled: false };
  }
}
