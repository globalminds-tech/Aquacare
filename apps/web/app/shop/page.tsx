import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@aquacare/db";
import { Skeleton } from "@aquacare/ui/components/ui/skeleton";
import { StorefrontShell } from "@/components/storefront-shell";
import { CatalogBrowser } from "@/components/catalog-browser";
import { getEnrichedProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Shop Water Purifiers, RO Systems & Genuine Spares",
  description:
    "Compare and buy RO, UV, UF, Alkaline, Copper, Under-Sink and Commercial water purifiers with live filters by brand, technology, capacity and price.",
};

async function ShopContent() {
  await connection();
  const [products, brands, categories, attrs] = await Promise.all([
    getEnrichedProducts(),
    prisma.brand.findMany({
      where: { isActive: true },
      select: { id: true, name: true, slug: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    }),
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

  const attrMap = new Map<string, { key: string; name: string; options: Set<string> }>();
  for (const a of attrs) {
    const existing = attrMap.get(a.key) ?? {
      key: a.key,
      name: a.name,
      options: new Set<string>(),
    };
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Shop Water Purifiers &amp; Genuine Spares
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Filter by purification technology, storage capacity, installation type, TDS range &amp; brand.
        </p>
      </div>

      <CatalogBrowser
        products={products}
        brands={brands}
        categories={categories}
        attributeGroups={attributeGroups}
      />
    </div>
  );
}

export default function ShopPage() {
  return (
    <StorefrontShell>
      <Suspense fallback={<div className="max-w-7xl mx-auto p-6"><Skeleton className="h-96 w-full" /></div>}>
        <ShopContent />
      </Suspense>
    </StorefrontShell>
  );
}
