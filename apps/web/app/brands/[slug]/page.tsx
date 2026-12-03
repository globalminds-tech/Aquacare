import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Sparkles } from "lucide-react";
import { prisma } from "@aquacare/db";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Skeleton } from "@aquacare/ui/components/ui/skeleton";
import { StorefrontShell } from "@/components/storefront-shell";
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full space-y-8">
      {/* Brand Header */}
      <div className="aqua-card p-5 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6">
          {brand.logoUrl && (
            <div className="w-44 sm:w-52 aspect-[1568/1003] rounded-2xl overflow-hidden bg-gradient-to-b from-[#e8f5ff] to-white border border-sky-100 shrink-0 shadow-xs flex items-center justify-center">
              <img
                src={brand.logoUrl}
                alt={brand.name}
                className="h-full w-full object-contain"
              />
            </div>
          )}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold">{brand.name} Water Purifiers</h1>
              <Badge variant="aqua">{brandProducts.length} Models Available</Badge>
            </div>
            {brand.description && (
              <p className="text-sm text-muted-foreground max-w-2xl">{brand.description}</p>
            )}
          </div>
        </div>
      </div>

      {/* Offer & Discounted Products of this Brand Shown FIRST */}
      {offerProducts.length > 0 && (
        <section className="rounded-3xl border border-success/25 bg-gradient-to-r from-emerald-50/70 via-white to-sky-50/70 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-extrabold flex items-center gap-2 text-foreground">
              <Sparkles className="size-5 text-success" />
              Top {brand.name} Offers &amp; Discounted Deals
            </h2>
            <Badge variant="success">{offerProducts.length} On Offer</Badge>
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
      <Suspense fallback={<div className="max-w-7xl mx-auto p-6"><Skeleton className="h-96 w-full" /></div>}>
        <BrandDetailContent params={params} />
      </Suspense>
    </StorefrontShell>
  );
}
