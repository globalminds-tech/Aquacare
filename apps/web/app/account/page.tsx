import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PaymentMethod, PaymentStatus, prisma } from "@aquacare/db";
import { StorefrontShell } from "@/components/storefront-shell";
import { AccountSkeleton } from "@/components/page-skeletons";
import { AccountClient } from "@/components/account-client";
import { getCurrentCustomer } from "@/lib/auth";
import { reconcileRazorpayPayment } from "@/lib/razorpay";

async function AccountContent() {
  const user = await getCurrentCustomer();
  if (!user) redirect("/login");

  const pendingRazorpayOrders = await prisma.order.findMany({
    where: {
      userId: user.id,
      paymentMethod: PaymentMethod.RAZORPAY,
      paymentStatus: PaymentStatus.PENDING,
    },
    select: { id: true },
    orderBy: { createdAt: "desc" },
    take: 3,
  });
  if (pendingRazorpayOrders.length > 0) {
    await Promise.all(pendingRazorpayOrders.map((o) => reconcileRazorpayPayment(o.id)));
  }

  const [addresses, orders, wishlists] = await Promise.all([
    prisma.address.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
    }),
    prisma.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.wishlist.findMany({
      where: { userId: user.id },
      include: {
        product: {
          include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
        },
      },
    }),
  ]);

  return (
    <AccountClient
      user={user}
      addresses={addresses}
      orders={orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        grandTotal: Number(o.grandTotal),
        createdAt: o.createdAt.toISOString(),
      }))}
      wishlist={wishlists.map((w) => ({
        id: w.product.id,
        slug: w.product.slug,
        name: w.product.name,
        sellingPrice: Number(w.product.sellingPrice),
        imageUrl: w.product.images[0]?.url || "/demo/products/ro-royal.svg",
      }))}
    />
  );
}

export default function AccountPage() {
  return (
    <StorefrontShell>
      <Suspense fallback={<AccountSkeleton />}>
        <AccountContent />
      </Suspense>
    </StorefrontShell>
  );
}
