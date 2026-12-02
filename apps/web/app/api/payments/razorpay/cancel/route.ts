import { z } from "zod";
import {
  PaymentMethod,
  PaymentStatus,
  prisma,
  releaseOrderReservation,
} from "@aquacare/db";

const cancelSchema = z.object({
  orderId: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  reason: z.string().max(240).optional(),
});

export async function POST(req: Request) {
  const parsed = cancelSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid cancellation payload" }, { status: 400 });
  }

  const { orderId, razorpayOrderId, reason } = parsed.data;

  const payment = await prisma.payment.findFirst({
    where: {
      orderId,
      providerOrderId: razorpayOrderId,
      provider: PaymentMethod.RAZORPAY,
    },
    include: { order: { select: { paymentStatus: true, orderNumber: true } } },
  });

  if (!payment) {
    return Response.json({ error: "Payment record not found" }, { status: 404 });
  }

  if (payment.order.paymentStatus === PaymentStatus.PAID) {
    return Response.json({
      cancelled: false,
      alreadyPaid: true,
      orderNumber: payment.order.orderNumber,
    });
  }

  const cancelled = await prisma.$transaction((tx) =>
    releaseOrderReservation(tx, {
      orderId,
      reason: reason || "Razorpay checkout cancelled before payment",
      markPaymentFailed: true,
    })
  );

  return Response.json({ cancelled });
}
