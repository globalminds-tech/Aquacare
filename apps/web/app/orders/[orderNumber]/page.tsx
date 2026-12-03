import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { CheckCircle2, Package, Truck } from "lucide-react";
import { formatINR, PaymentMethod, PaymentStatus, prisma } from "@aquacare/db";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { StorefrontShell } from "@/components/storefront-shell";
import { OrderDetailSkeleton } from "@/components/page-skeletons";
import { reconcileRazorpayPayment } from "@/lib/razorpay";

async function OrderStatusContent({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  await connection();
  const { orderNumber } = await params;
  let order = await prisma.order.findUnique({
    where: { orderNumber },
    include: {
      items: true,
      history: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!order) notFound();

  if (
    order.paymentMethod === PaymentMethod.RAZORPAY &&
    order.paymentStatus === PaymentStatus.PENDING
  ) {
    const rec = await reconcileRazorpayPayment(order.id);
    if (rec.reconciled) {
      order = await prisma.order.findUniqueOrThrow({
        where: { orderNumber },
        include: {
          items: true,
          history: { orderBy: { createdAt: "asc" } },
        },
      });
    }
  }
  const addr = order.shippingAddress as Record<string, string>;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 w-full space-y-6">
      <div className="aqua-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-emerald-50/70 via-white to-sky-50/70">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="size-8 text-success shrink-0" />
          <div>
            <p className="text-xs font-bold uppercase text-success">Order Tracking &amp; Confirmation</p>
            <h1 className="text-2xl font-extrabold font-mono">{order.orderNumber}</h1>
            <p className="text-xs text-muted-foreground mt-1">
              Placed on {order.createdAt.toLocaleString("en-IN")} · {order.paymentMethod} ({order.paymentStatus})
            </p>
          </div>
        </div>
        <Badge variant="aqua" className="text-sm px-4 py-1.5">{order.status}</Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="aqua-card p-5 space-y-3">
          <h2 className="font-bold flex items-center gap-2 text-base">
            <Truck className="size-4 text-primary" /> Status Timeline
          </h2>
          <div className="space-y-3">
            {order.history.map((h) => (
              <div key={h.id} className="flex items-start justify-between gap-2 text-xs border-l-2 border-primary pl-3 py-1">
                <div>
                  <p className="font-bold text-foreground">{h.status}</p>
                  <p className="text-muted-foreground">{h.note}</p>
                </div>
                <span className="text-muted-foreground shrink-0">
                  {h.createdAt.toLocaleDateString("en-IN")}
                </span>
              </div>
            ))}
          </div>
          {order.trackingNumber && (
            <div className="rounded-xl bg-secondary p-3 text-xs">
              <p className="font-bold text-primary">
                Courier: {order.courierName || "Express Partner"} · AWB: {order.trackingNumber}
              </p>
            </div>
          )}
        </div>

        <div className="aqua-card p-5 space-y-3">
          <h2 className="font-bold flex items-center gap-2 text-base">
            <Package className="size-4 text-primary" /> Delivery &amp; Totals
          </h2>
          <div className="text-xs text-muted-foreground space-y-1">
            <p className="font-bold text-foreground text-sm">{addr.fullName}</p>
            <p>{addr.line1}, {addr.city}, {addr.state} - {addr.pincode}</p>
            <p>Phone: {addr.phone}</p>
          </div>
          <div className="border-t border-border pt-3 space-y-1.5 text-sm">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between text-xs">
                <span>{item.quantity}× {item.title}</span>
                <span className="font-bold">{formatINR(item.lineTotal)}</span>
              </div>
            ))}
            <div className="flex justify-between font-extrabold text-primary pt-2 border-t border-border">
              <span>Grand Total (incl. GST)</span>
              <span>{formatINR(order.grandTotal)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="text-center">
        <Link href="/shop" className="text-sm font-bold text-primary hover:underline">
          ← Continue Shopping Water Purifiers
        </Link>
      </div>
    </div>
  );
}

export default function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  return (
    <StorefrontShell>
      <Suspense fallback={<OrderDetailSkeleton />}>
        <OrderStatusContent params={params} />
      </Suspense>
    </StorefrontShell>
  );
}
