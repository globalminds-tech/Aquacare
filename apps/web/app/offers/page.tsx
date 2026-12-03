import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { BadgePercent, Ticket } from "lucide-react";
import { prisma } from "@aquacare/db";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { StorefrontShell } from "@/components/storefront-shell";
import { OffersSkeleton } from "@/components/page-skeletons";
import { ProductCard } from "@/components/product-card";
import { CountdownTimer } from "@/components/countdown-timer";
import { getEnrichedProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Special Offers, Flash Sales & Promo Coupons",
  description:
    "Save big on RO, UV, Alkaline & Copper water purifiers plus genuine replacement filter kits.",
};

async function OffersContent() {
  await connection();
  const now = new Date();
  const [products, rawCoupons] = await Promise.all([
    getEnrichedProducts({ onlyOnOffer: true }),
    prisma.coupon.findMany({
      where: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const coupons = rawCoupons.filter(
    (c) => c.usageLimit === null || c.usedCount < c.usageLimit
  );

  const flashEnds = products.find((p) => p.pricing.activeOffer?.isFlashSale)?.pricing.activeOffer?.endsAt;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 w-full space-y-8">
      <div className="aqua-navy-gradient rounded-3xl p-6 sm:p-8 text-white flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2">
            <BadgePercent className="size-7 text-sky-300" />
            AquaCare Deals &amp; Flash Offers
          </h1>
          <p className="text-sm text-sky-100">
            Instant brand &amp; category discounts plus extra checkout savings with promo codes.
          </p>
        </div>
        {flashEnds && (
          <div className="bg-white rounded-2xl px-4 py-2">
            <CountdownTimer endsAt={flashEnds} />
          </div>
        )}
      </div>

      {coupons.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {coupons.map((c) => (
            <div key={c.id} className="aqua-card p-4 flex items-center justify-between gap-3 border-dashed border-primary/40">
              <div>
                <p className="font-mono font-extrabold text-primary text-base flex items-center gap-1.5">
                  <Ticket className="size-4 text-success" />
                  {c.code}
                </p>
                <p className="text-xs text-muted-foreground mt-1">{c.description}</p>
              </div>
              <Badge variant="success">
                {c.discountType === "PERCENT" ? `${Number(c.discountValue)}% OFF` : `₹${Number(c.discountValue)} OFF`}
              </Badge>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}

export default function OffersPage() {
  return (
    <StorefrontShell>
      <Suspense fallback={<OffersSkeleton />}>
        <OffersContent />
      </Suspense>
    </StorefrontShell>
  );
}
