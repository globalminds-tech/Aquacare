import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@aquacare/db";
import { StorefrontShell } from "@/components/storefront-shell";
import { WishlistSkeleton } from "@/components/page-skeletons";
import { WishlistClient } from "@/components/wishlist-client";
import { getCurrentCustomer } from "@/lib/auth";
import { getEnrichedProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "My Wishlist",
  description:
    "View your saved RO, UV, Alkaline & Copper water purifiers and move them to your cart anytime.",
};

async function WishlistContent() {
  await connection();
  const user = await getCurrentCustomer();

  if (!user) {
    return <WishlistClient isSignedIn={false} initialProducts={[]} />;
  }

  const [savedRows, allProducts] = await Promise.all([
    prisma.wishlist.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: { productId: true },
    }),
    getEnrichedProducts(),
  ]);

  const byId = new Map(allProducts.map((p) => [p.id, p]));
  const wishlistProducts = savedRows
    .map((r) => byId.get(r.productId))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return <WishlistClient isSignedIn={true} initialProducts={wishlistProducts} />;
}

export default function WishlistPage() {
  return (
    <StorefrontShell>
      <Suspense fallback={<WishlistSkeleton />}>
        <WishlistContent />
      </Suspense>
    </StorefrontShell>
  );
}
