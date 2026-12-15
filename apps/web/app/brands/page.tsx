import { Suspense } from "react";
import { connection } from "next/server";
import Image from "next/image";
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

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {brands.map((b) => (
          <Link
            key={b.id}
            href={`/brands/${b.slug}`}
            className="group aqua-card overflow-hidden flex flex-col justify-between hover:border-primary hover:-translate-y-0.5 transition-all"
          >
            <div className="relative aspect-[1552/1013] w-full bg-white flex items-center justify-center overflow-hidden">
              {b.logoUrl ? (
                <Image
                  src={b.logoUrl}
                  alt={b.name}
                  fill
                  sizes="(max-width: 640px) 46vw, (max-width: 1024px) 32vw, 240px"
                  unoptimized={b.logoUrl.startsWith("data:") || b.logoUrl.endsWith(".svg")}
                  className="object-cover object-center transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <span className="text-lg font-extrabold text-primary px-3 text-center">{b.name}</span>
              )}
            </div>

            <div className="p-3.5 flex flex-1 flex-col justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-foreground group-hover:text-primary transition-colors truncate">
                    {b.name}
                  </h2>
                  <Badge variant="aqua" className="shrink-0 px-2 py-0.5 text-[10px]">
                    {b._count.products}
                  </Badge>
                </div>
                {b.description && (
                  <p className="text-[11px] text-muted-foreground leading-snug line-clamp-2">
                    {b.description}
                  </p>
                )}
              </div>
              <span className="text-[11px] font-bold text-primary flex items-center gap-1 pt-0.5">
                Explore <ArrowRight className="size-3" />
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
