import { connection } from "next/server";
import { cacheLife } from "next/cache";
import {
  computeEffectivePrice,
  prisma,
  ProductStatus,
  ReviewStatus,
  summarizeInventory,
  type ActiveOfferRecord,
  type EffectivePricingResult,
  type StockSummary,
} from "@aquacare/db";
import type { ExpertGuidanceSettings } from "@/components/expert-guidance-section";

export type EnrichedProduct = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  brandId: string;
  categoryId: string;
  description: string;
  shortDescription: string | null;
  features: string[];
  whatsInBox: string[];
  warrantyText: string | null;
  installationInfo: string | null;
  taxPercent: number;
  weightGrams: number | null;
  metaTitle: string | null;
  metaDescription: string | null;
  isFeatured: boolean;
  isPopular: boolean;
  viewCount: number;
  avgRating: number;
  reviewCount: number;
  unitsSoldCount: number;
  createdAt: string;
  updatedAt: string;
  brand: { id: string; name: string; slug: string; logoUrl: string | null };
  category: { id: string; name: string; slug: string };
  images: Array<{ id: string; url: string; altText: string; sortOrder: number }>;
  attributes: Array<{ attributeId: string; key: string; name: string; value: string }>;
  variants: Array<{
    id: string;
    sku: string;
    name: string;
    color: string | null;
    capacity: string | null;
    mrp: number;
    sellingPrice: number;
  }>;
  faqs: Array<{ id: string; question: string; answer: string }>;
  pricing: EffectivePricingResult;
  stock: StockSummary;
};

export async function getActiveOffers(): Promise<ActiveOfferRecord[]> {
  await connection();
  const now = new Date();
  return prisma.offer.findMany({
    where: {
      isActive: true,
      startsAt: { lte: now },
      endsAt: { gte: now },
    },
    orderBy: { endsAt: "asc" },
  });
}

export async function getEnrichedProducts(options?: {
  brandSlug?: string;
  categorySlug?: string;
  onlyPopular?: boolean;
  onlyOnOffer?: boolean;
  search?: string;
  take?: number;
}): Promise<EnrichedProduct[]> {
  await connection();
  const [offers, rows, reviewStats] = await Promise.all([
    getActiveOffers(),
    prisma.product.findMany({
      where: {
        status: ProductStatus.PUBLISHED,
        ...(options?.brandSlug ? { brand: { slug: options.brandSlug, isActive: true } } : {}),
        ...(options?.categorySlug
          ? {
            OR: [
              { category: { slug: options.categorySlug } },
              { category: { parent: { slug: options.categorySlug } } },
            ],
          }
          : {}),
        ...(options?.onlyPopular ? { isPopular: true } : {}),
        ...(options?.search
          ? {
            OR: [
              { name: { contains: options.search, mode: "insensitive" } },
              { sku: { contains: options.search, mode: "insensitive" } },
              { description: { contains: options.search, mode: "insensitive" } },
              { brand: { name: { contains: options.search, mode: "insensitive" } } },
            ],
          }
          : {}),
      },
      include: {
        brand: { select: { id: true, name: true, slug: true, logoUrl: true } },
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: "asc" } },
        inventoryItems: true,
        attributeValues: { include: { attribute: { select: { key: true, name: true } } } },
        variants: { where: { isActive: true } },
        faqs: { orderBy: { sortOrder: "asc" } },
      },
      orderBy: [{ isPopular: "desc" }, { unitsSoldCount: "desc" }, { createdAt: "desc" }],
      ...(options?.take ? { take: options.take } : {}),
    }),
    prisma.review.groupBy({
      by: ["productId"],
      where: { status: ReviewStatus.APPROVED },
      _count: { _all: true },
      _avg: { rating: true },
    }),
  ]);

  const reviewStatsByProduct = new Map(
    reviewStats.map((r) => [
      r.productId,
      {
        reviewCount: r._count._all,
        avgRating: r._avg.rating ? Number(r._avg.rating.toFixed(1)) : 0,
      },
    ])
  );

  const enriched: EnrichedProduct[] = rows.map((p) => {
    const pricing = computeEffectivePrice(p, offers);
    const stock = summarizeInventory(p.inventoryItems);
    const realReviews = reviewStatsByProduct.get(p.id);

    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      brandId: p.brandId,
      categoryId: p.categoryId,
      description: p.description,
      shortDescription: p.shortDescription,
      features: Array.isArray(p.features) ? (p.features as string[]) : [],
      whatsInBox: Array.isArray(p.whatsInBox) ? (p.whatsInBox as string[]) : [],
      warrantyText: p.warrantyText,
      installationInfo: p.installationInfo,
      taxPercent: Number(p.taxPercent),
      weightGrams: p.weightGrams,
      metaTitle: p.metaTitle,
      metaDescription: p.metaDescription,
      isFeatured: p.isFeatured,
      isPopular: p.isPopular,
      viewCount: p.viewCount,
      avgRating:
        Number(p.avgRating) > 0
          ? Number(Number(p.avgRating).toFixed(1))
          : (realReviews?.avgRating ?? 0),
      reviewCount: p.reviewCount > 0 ? p.reviewCount : (realReviews?.reviewCount ?? 0),
      unitsSoldCount: p.unitsSoldCount,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
      brand: p.brand,
      category: p.category,
      images: p.images,
      attributes: p.attributeValues.map((av) => ({
        attributeId: av.attributeId,
        key: av.attribute.key,
        name: av.attribute.name,
        value: av.value,
      })),
      variants: p.variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        name: v.name,
        color: v.color,
        capacity: v.capacity,
        mrp: Number(v.mrp),
        sellingPrice: Number(v.sellingPrice),
      })),
      faqs: p.faqs,
      pricing,
      stock,
    };
  });

  if (options?.onlyOnOffer) {
    return enriched.filter((p) => p.pricing.hasOffer);
  }
  return enriched;
}

export async function getEnrichedProductBySlug(slug: string): Promise<EnrichedProduct | null> {
  await connection();
  const [offers, p] = await Promise.all([
    getActiveOffers(),
    prisma.product.findFirst({
      where: { slug, status: ProductStatus.PUBLISHED },
      include: {
        brand: { select: { id: true, name: true, slug: true, logoUrl: true } },
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: "asc" } },
        inventoryItems: true,
        attributeValues: { include: { attribute: { select: { key: true, name: true } } } },
        variants: { where: { isActive: true } },
        faqs: { orderBy: { sortOrder: "asc" } },
      },
    }),
  ]);

  if (!p) return null;

  const reviewAgg = await prisma.review.aggregate({
    where: { productId: p.id, status: ReviewStatus.APPROVED },
    _count: { _all: true },
    _avg: { rating: true },
  });
  const realReviewCount = reviewAgg._count._all;
  const realAvgRating = reviewAgg._avg.rating ? Number(reviewAgg._avg.rating.toFixed(1)) : 0;

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    sku: p.sku,
    brandId: p.brandId,
    categoryId: p.categoryId,
    description: p.description,
    shortDescription: p.shortDescription,
    features: Array.isArray(p.features) ? (p.features as string[]) : [],
    whatsInBox: Array.isArray(p.whatsInBox) ? (p.whatsInBox as string[]) : [],
    warrantyText: p.warrantyText,
    installationInfo: p.installationInfo,
    taxPercent: Number(p.taxPercent),
    weightGrams: p.weightGrams,
    metaTitle: p.metaTitle,
    metaDescription: p.metaDescription,
    isFeatured: p.isFeatured,
    isPopular: p.isPopular,
    viewCount: p.viewCount,
    avgRating:
      Number(p.avgRating) > 0
        ? Number(Number(p.avgRating).toFixed(1))
        : realAvgRating,
    reviewCount: p.reviewCount > 0 ? p.reviewCount : realReviewCount,
    unitsSoldCount: p.unitsSoldCount,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
    brand: p.brand,
    category: p.category,
    images: p.images,
    attributes: p.attributeValues.map((av) => ({
      attributeId: av.attributeId,
      key: av.attribute.key,
      name: av.attribute.name,
      value: av.value,
    })),
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      name: v.name,
      color: v.color,
      capacity: v.capacity,
      mrp: Number(v.mrp),
      sellingPrice: Number(v.sellingPrice),
    })),
    faqs: p.faqs,
    pricing: computeEffectivePrice(p, offers),
    stock: summarizeInventory(p.inventoryItems),
  };
}

export async function getSiteSettingsMap() {
  await connection();
  const rows = await prisma.siteSetting.findMany();
  const map = new Map<string, Record<string, unknown>>();
  for (const r of rows) {
    map.set(r.key, r.value as Record<string, unknown>);
  }
  return {
    company: (map.get("company") || {}) as Record<string, string>,
    commerce: (map.get("commerce") || {}) as Record<string, number | string>,
    expertGuidance: (map.get("expert_guidance") || {}) as ExpertGuidanceSettings,
  };
}

export async function getCachedProductSeo(slug: string) {
  "use cache";
  cacheLife("seconds");
  return prisma.product.findFirst({
    where: { slug, status: ProductStatus.PUBLISHED },
    select: {
      name: true,
      slug: true,
      description: true,
      metaTitle: true,
      metaDescription: true,
      images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
    },
  });
}

export async function getCachedBrandSeo(slug: string) {
  "use cache";
  cacheLife("seconds");
  return prisma.brand.findUnique({
    where: { slug },
    select: { name: true, description: true },
  });
}

export async function getCachedPolicySeo(slug: string) {
  "use cache";
  cacheLife("seconds");
  return prisma.cmsPage.findUnique({
    where: { slug },
    select: { title: true, content: true, metaTitle: true, metaDescription: true },
  });
}
