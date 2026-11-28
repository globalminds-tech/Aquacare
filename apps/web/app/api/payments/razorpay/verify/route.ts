import crypto from "node:crypto";
import { z } from "zod";
import {
  OrderStatus,
  PaymentStatus,
  prisma,
  recordStockMovement,
  StockMovementType,
} from "@aquacare/db";
import { resolveCart } from "@/lib/auth";

const verifySchema = z.object({
  orderId: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().optional(),
  simulated: z.boolean().optional(),
});

export async function POST(req: Request) {
  const parsed = verifySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid payment verification payload" }, { status: 400 });
  }

  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature, simulated } =
    parsed.data;

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (secret && !simulated) {
    const expected = crypto
      .createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");
    if (expected !== razorpay_signature) {
      await prisma.order.update({
        where: { id: orderId },
        data: { paymentStatus: PaymentStatus.FAILED },
      });
      return Response.json({ error: "Payment signature verification failed" }, { status: 400 });
    }
  }

  const { cart } = await resolveCart(false);

  const order = await prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { items: true },
    });

    if (existing.paymentStatus !== PaymentStatus.PAID) {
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
    }

    await tx.payment.updateMany({
      where: { orderId },
      data: {
        providerPaymentId: razorpay_payment_id,
        status: PaymentStatus.PAID,
      },
    });

    const updated = await tx.order.update({
      where: { id: orderId },
      data: {
        paymentStatus: PaymentStatus.PAID,
        status: OrderStatus.CONFIRMED,
        history: {
          create: {
            status: OrderStatus.CONFIRMED,
            note: `Payment verified (${razorpay_payment_id})`,
          },
        },
      },
    });

    if (cart) {
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    }

    return updated;
  });

  return Response.json({ ok: true, orderNumber: order.orderNumber });
}
