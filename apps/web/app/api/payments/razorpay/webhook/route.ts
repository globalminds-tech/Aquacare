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

  const sigValid =
    Boolean(signature) &&
    signature!.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(signature!, "utf8"), Buffer.from(expected, "utf8"));

  if (!sigValid) {
    return Response.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  let body: RazorpayWebhookPayload;
  try {
    body = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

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
      const existingOrder = await tx.order.findUnique({
        where: { id: payment.orderId },
        select: { couponCode: true, paymentStatus: true },
      });
      if (!existingOrder || existingOrder.paymentStatus === PaymentStatus.PAID) {
        return;
      }

      const failedClaim = await tx.payment.updateMany({
        where: { id: payment.id, status: PaymentStatus.PENDING },
        data: { providerPaymentId: rzpPaymentId, status: PaymentStatus.FAILED },
      });
      if (failedClaim.count === 0) {
        return;
      }

      const released = await releaseOrderReservation(tx, {
        orderId: payment.orderId,
        reason: `Razorpay payment failed (${rzpPaymentId})`,
        markPaymentFailed: true,
      });
      if (
        released &&
        existingOrder.couponCode &&
        existingOrder.paymentStatus !== PaymentStatus.FAILED
      ) {
        await releaseCouponUsage(tx, existingOrder.couponCode);
      }
    });
  }

  return Response.json({ ok: true });
}
