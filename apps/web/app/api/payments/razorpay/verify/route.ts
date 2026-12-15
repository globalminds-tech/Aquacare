import crypto from "node:crypto";
import { z } from "zod";
import { PaymentStatus, prisma } from "@aquacare/db";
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
    const sigValid =
      Boolean(razorpay_signature) &&
      razorpay_signature!.length === expected.length &&
      crypto.timingSafeEqual(
        Buffer.from(razorpay_signature!, "utf8"),
        Buffer.from(expected, "utf8")
      );
    if (!sigValid) {
      return Response.json({ error: "Payment signature verification failed" }, { status: 400 });
    }

    // Ensure the Razorpay order ID belongs to this order, and read status
    // (status updates are handled exclusively by the Razorpay webhook).
    const payment = await prisma.payment.findFirst({
      where: { orderId, providerOrderId: razorpay_order_id },
      include: { order: { select: { orderNumber: true, paymentStatus: true } } },
    });
    if (!payment) {
      return Response.json({ error: "Order payment record not found" }, { status: 404 });
    }

    return Response.json({
      ok: true,
      orderNumber: payment.order.orderNumber,
      paymentStatus: payment.order.paymentStatus,
      awaitingWebhook: payment.order.paymentStatus !== PaymentStatus.PAID,
    });
  }

  if (!simulated) {
    return Response.json({ error: "Razorpay secret is not configured" }, { status: 500 });
  }

  const { cart } = await resolveCart(false);
  try {
    const order = await confirmRazorpayOrderPayment({
      orderId,
      razorpayPaymentId: razorpay_payment_id,
      cartId: cart?.id,
    });

    return Response.json({ ok: true, orderNumber: order.orderNumber, paymentStatus: order.paymentStatus });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Payment confirmation failed";
    return Response.json({ error: message }, { status: 400 });
  }
}
