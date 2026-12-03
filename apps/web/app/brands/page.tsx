import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { prisma } from "@aquacare/db";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { StorefrontShell } from "@/components/storefront-shell";
import { BrandsGridSkeleton } from "@/components/page-skeletons";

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
            className="group aqua-card overflow-hidden flex flex-col justify-between hover:border-primary hover:-translate-y-0.5 transition-all"
          >
            <div className="relative h-32 sm:h-36 w-full bg-white border-b border-border/70 flex items-center justify-center overflow-hidden">
              {b.logoUrl ? (
                <img
                  src={b.logoUrl}
                  alt={b.name}
                  className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <span className="text-2xl font-extrabold text-primary px-4 text-center">{b.name}</span>
              )}
              <Badge variant="aqua" className="absolute right-3 top-3 shadow-xs">
                {b._count.products} Products
              </Badge>
            </div>

            <div className="p-5 flex flex-1 flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <h2 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                  {b.name}
                </h2>
                {b.description && (
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                    {b.description}
                  </p>
                )}
              </div>
              <span className="text-xs font-bold text-primary flex items-center gap-1 pt-1">
                Explore {b.name} Purifiers &amp; Offers <ArrowRight className="size-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function BrandsPage() {
  return (
    <StorefrontShell>
      <Suspense fallback={<BrandsGridSkeleton />}>
        <BrandsListContent />
      </Suspense>
    </StorefrontShell>
  );
}
