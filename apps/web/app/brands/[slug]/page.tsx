import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Sparkles } from "lucide-react";
import { prisma } from "@aquacare/db";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { StorefrontShell } from "@/components/storefront-shell";
import { CatalogSkeleton } from "@/components/page-skeletons";
import { ProductCard } from "@/components/product-card";
import { CatalogBrowser } from "@/components/catalog-browser";
import { getCachedBrandSeo, getEnrichedProducts } from "@/lib/catalog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const brand = await getCachedBrandSeo(slug);
  if (!brand) return { title: "Brand Not Found" };
  return {
    title: `${brand.name} Water Purifiers, Offers & Spares`,
    description: brand.description || `Buy genuine ${brand.name} RO, UV & Alkaline water purifiers at AquaCareShop.com.`,
  };
}

async function BrandDetailContent({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const brand = await prisma.brand.findUnique({ where: { slug, isActive: true } });
  if (!brand) notFound();

  const [brandProducts, categories, attrs] = await Promise.all([
    getEnrichedProducts({ brandSlug: slug }),
    prisma.category.findMany({
      where: { isActive: true, parentId: null },
      select: { id: true, name: true, slug: true },
      orderBy: { displayOrder: "asc" },
    }),
    prisma.categoryAttribute.findMany({
      where: { isFilterable: true },
      orderBy: { displayOrder: "asc" },
    }),
  ]);

  const offerProducts = brandProducts.filter((p) => p.pricing.hasOffer);

  const attrMap = new Map<string, { key: string; name: string; options: Set<string> }>();
  for (const a of attrs) {
    const existing = attrMap.get(a.key) ?? { key: a.key, name: a.name, options: new Set<string>() };
    if (Array.isArray(a.options)) {
      for (const opt of a.options as string[]) existing.options.add(opt);
    }
    attrMap.set(a.key, existing);
  }
  const attributeGroups = Array.from(attrMap.values()).map((g) => ({
    key: g.key,
    name: g.name,
    options: Array.from(g.options),
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-8 w-full space-y-5 sm:space-y-8">
      {/* Brand Header */}
      <div className="aqua-card p-3.5 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-6">
        <div className="flex flex-row items-center gap-3.5 sm:gap-6">
          {brand.logoUrl && (
            <div className="relative w-20 sm:w-52 aspect-[1552/1013] rounded-xl sm:rounded-2xl overflow-hidden bg-white border border-border/60 shrink-0 shadow-xs flex items-center justify-center">
              <Image
                src={brand.logoUrl}
                alt={brand.name}
                fill
                sizes="(max-width: 640px) 80px, 208px"
                unoptimized={brand.logoUrl.startsWith("data:") || brand.logoUrl.endsWith(".svg")}
                className="object-cover object-center"
              />
            </div>
          )}
          <div className="min-w-0 space-y-1 sm:space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <h1 className="text-base sm:text-3xl font-extrabold leading-tight">{brand.name} Water Purifiers</h1>
              <Badge variant="aqua" className="text-[10px] sm:text-xs px-2 py-0.5 sm:px-2.5">{brandProducts.length} Models Available</Badge>
            </div>
            {brand.description && (
              <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl line-clamp-2 sm:line-clamp-none">{brand.description}</p>
            )}
          </div>
        </div>
      </div>

      {/* Offer & Discounted Products of this Brand Shown FIRST */}
      {offerProducts.length > 0 && (
        <section className="rounded-2xl sm:rounded-3xl border border-success/25 bg-gradient-to-r from-emerald-50/70 via-white to-sky-50/70 p-3.5 sm:p-6 space-y-3 sm:space-y-4">
          <div className="flex items-start sm:items-center justify-between gap-2">
            <h2 className="text-sm sm:text-xl font-extrabold flex items-start sm:items-center gap-1.5 sm:gap-2 text-foreground leading-snug">
              <Sparkles className="size-4 sm:size-5 text-success shrink-0 mt-0.5 sm:mt-0" />
              <span>Top {brand.name} Offers &amp; Discounted Deals</span>
            </h2>
            <Badge variant="success" className="shrink-0 whitespace-nowrap text-[10px] sm:text-xs">{offerProducts.length} On Offer</Badge>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {offerProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Scoped Catalog Filter + All Brand Products */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold">All {brand.name} Products</h2>
        <CatalogBrowser
          products={brandProducts}
          brands={[{ id: brand.id, name: brand.name, slug: brand.slug }]}
          categories={categories}
          attributeGroups={attributeGroups}
          lockedBrandSlug={brand.slug}
        />
      </section>
    </div>
  );
}

export default function BrandDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <StorefrontShell>
      <Suspense fallback={<CatalogSkeleton />}>
        <BrandDetailContent params={params} />
      </Suspense>
    </StorefrontShell>
  );
}
