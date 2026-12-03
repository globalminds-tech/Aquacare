import crypto from "node:crypto";
import { z } from "zod";
import { OrderStatus, PaymentStatus, prisma, releaseCouponUsage } from "@aquacare/db";
import { resolveCart } from "@/lib/auth";
import { confirmRazorpayOrderPayment } from "@/lib/razorpay";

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
  if (secret) {
    const expected = crypto
      .createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");
    if (!razorpay_signature || expected !== razorpay_signature) {
      await prisma.$transaction(async (tx) => {
        const order = await tx.order.findUnique({
          where: { id: orderId },
          select: { couponCode: true, status: true },
        });
        const claim = await tx.order.updateMany({
          where: { id: orderId, paymentStatus: { not: PaymentStatus.FAILED } },
          data: { paymentStatus: PaymentStatus.FAILED },
        });
        await tx.payment.updateMany({
          where: { orderId, status: PaymentStatus.PENDING },
          data: { status: PaymentStatus.FAILED },
        });
        if (
          claim.count > 0 &&
          order?.couponCode &&
          order.status !== OrderStatus.CANCELLED
        ) {
          await releaseCouponUsage(tx, order.couponCode);
        }
      });
      return Response.json({ error: "Payment signature verification failed" }, { status: 400 });
    }
  } else if (!simulated) {
    return Response.json({ error: "Razorpay secret is not configured" }, { status: 500 });
  }

  const { cart } = await resolveCart(false);
  try {
    const order = await confirmRazorpayOrderPayment({
      orderId,
      razorpayPaymentId: razorpay_payment_id,
      cartId: cart?.id,
    });

    return Response.json({ ok: true, orderNumber: order.orderNumber });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Payment confirmation failed";
    return Response.json({ error: message }, { status: 400 });
  }
}
