import { notFound } from "next/navigation";
import { prisma } from "@aquacare/db";
import { AdminDetailSkeleton, AdminPageShell } from "@/components/admin/admin-page-shell";
import { OrderDetailClient } from "@/components/admin/order-detail-client";
import { requireStaffOrAdmin } from "@/lib/admin-auth";

async function OrderDetailContent({ params }: { params: Promise<{ id: string }> }) {
  await requireStaffOrAdmin();
  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, email: true, phone: true } },
      items: true,
      history: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!order) notFound();

  return (
    <OrderDetailClient
      order={{
        ...order,
        subtotal: Number(order.subtotal),
        discountTotal: Number(order.discountTotal),
        couponDiscount: Number(order.couponDiscount),
        gstTotal: Number(order.gstTotal),
        shippingFee: Number(order.shippingFee),
        grandTotal: Number(order.grandTotal),
        shippingAddress: order.shippingAddress as Record<string, string>,
        createdAt: order.createdAt.toISOString(),
        items: order.items.map((i) => ({
          id: i.id,
          sku: i.sku,
          title: i.title,
          imageUrl: i.imageUrl,
          unitPrice: Number(i.unitPrice),
          quantity: i.quantity,
          lineTotal: Number(i.lineTotal),
        })),
        history: order.history.map((h) => ({
          id: h.id,
          status: h.status,
          note: h.note,
          createdAt: h.createdAt.toISOString(),
        })),
      }}
    />
  );
}

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <AdminPageShell skeleton={<AdminDetailSkeleton />}>
      <OrderDetailContent params={params} />
    </AdminPageShell>
  );
}
