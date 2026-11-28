import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { prisma } from "@aquacare/db";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { StorefrontShell } from "@/components/storefront-shell";

export const metadata: Metadata = {
  title: "Authorized Water Purifier Brands",
  description:
    "Browse water purifiers from Aquaguard, KENT, Pureit, A.O. Smith, Livpure, Atomberg, Blue Star, Purosis & Aqua Care Hi-Tech Systems.",
};

async function BrandsListContent() {
  await connection();
  const brands = await prisma.brand.findMany({
    where: { isActive: true },
    include: { _count: { select: { products: { where: { status: "PUBLISHED" } } } } },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 w-full space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Authorized Brands</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Every water purifier brand carries 100% genuine warranty and GST billing.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {brands.map((b) => (
          <Link
            key={b.id}
            href={`/brands/${b.slug}`}
            className="aqua-card p-6 flex flex-col justify-between gap-4 hover:border-primary hover:-translate-y-0.5 transition-all"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                {b.logoUrl ? (
                  <img src={b.logoUrl} alt={b.name} className="h-12 w-36 object-contain" />
                ) : (
                  <span className="text-xl font-extrabold text-primary">{b.name}</span>
                )}
                <Badge variant="aqua">{b._count.products} Products</Badge>
              </div>
              <h2 className="text-lg font-bold">{b.name}</h2>
              {b.description && (
                <p className="text-xs text-muted-foreground leading-relaxed">{b.description}</p>
              )}
            </div>
            <span className="text-xs font-bold text-primary flex items-center gap-1">
              Explore {b.name} Purifiers &amp; Offers <ArrowRight className="size-3.5" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function BrandsPage() {
  return (
    <StorefrontShell>
      <Suspense fallback={<div className="max-w-7xl mx-auto p-10 h-64 animate-pulse" />}>
        <BrandsListContent />
      </Suspense>
    </StorefrontShell>
  );
}
