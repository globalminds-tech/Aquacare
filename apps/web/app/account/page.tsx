import { Suspense } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@aquacare/db";
import { Skeleton } from "@aquacare/ui/components/ui/skeleton";
import { StorefrontShell } from "@/components/storefront-shell";
import { AccountClient } from "@/components/account-client";
import { getCurrentCustomer } from "@/lib/auth";

async function AccountContent() {
  const user = await getCurrentCustomer();
  if (!user) redirect("/login");

  const [addresses, orders, wishlists] = await Promise.all([
    prisma.address.findMany({ where: { userId: user.id } }),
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
      <Suspense fallback={<div className="max-w-6xl mx-auto p-8"><Skeleton className="h-64 w-full" /></div>}>
        <AccountContent />
      </Suspense>
    </StorefrontShell>
  );
}
