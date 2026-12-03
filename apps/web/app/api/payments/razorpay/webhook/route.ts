import crypto from "node:crypto";
import { PaymentStatus, prisma, releaseCouponUsage, releaseOrderReservation } from "@aquacare/db";
import { confirmRazorpayOrderPayment } from "@/lib/razorpay";

type RazorpayWebhookPayload = {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
      };
    };
  };
};

export async function POST(req: Request) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return Response.json({ error: "Webhook secret not configured" }, { status: 503 });
  }

  const signature = req.headers.get("x-razorpay-signature");
  const rawBody = await req.text();

  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  if (!signature || signature !== expected) {
    return Response.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  const body = JSON.parse(rawBody) as RazorpayWebhookPayload;
  const rzpOrderId = body.payload?.payment?.entity?.order_id;
  const rzpPaymentId = body.payload?.payment?.entity?.id;

  if (!rzpOrderId || !rzpPaymentId) {
    return Response.json({ ok: true });
  }

  const payment = await prisma.payment.findFirst({
    where: { providerOrderId: rzpOrderId },
  });
  if (!payment) {
    return Response.json({ ok: true });
  }

  if (body.event === "payment.captured") {
    await confirmRazorpayOrderPayment({
      orderId: payment.orderId,
      razorpayPaymentId: rzpPaymentId,
    });
  } else if (body.event === "payment.failed") {
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: { providerPaymentId: rzpPaymentId, status: PaymentStatus.FAILED },
      });
      const existingOrder = await tx.order.findUnique({
        where: { id: payment.orderId },
        select: { couponCode: true, paymentStatus: true },
      });
      const released = await releaseOrderReservation(tx, {
        orderId: payment.orderId,
        reason: `Razorpay payment failed (${rzpPaymentId})`,
        markPaymentFailed: true,
      });
      if (
        released &&
        existingOrder?.couponCode &&
        existingOrder.paymentStatus !== PaymentStatus.FAILED
      ) {
        await releaseCouponUsage(tx, existingOrder.couponCode);
      }
    });
  }

  return Response.json({ ok: true });
}
