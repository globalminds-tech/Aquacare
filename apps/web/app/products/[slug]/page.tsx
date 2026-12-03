import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { prisma, ReviewStatus } from "@aquacare/db";
import { StorefrontShell } from "@/components/storefront-shell";
import { ProductDetailSkeleton } from "@/components/page-skeletons";
import { ProductDetailClient } from "@/components/product-detail-client";
import { getCachedProductSeo, getEnrichedProductBySlug, getEnrichedProducts } from "@/lib/catalog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getCachedProductSeo(slug);
  if (!product) return { title: "Product Not Found" };

  const mainImg = product.images[0]?.url || "/demo/products/ro-royal.svg";

  return {
    title: product.metaTitle || product.name,
    description: product.metaDescription || product.description.slice(0, 158),
    openGraph: {
      title: product.metaTitle || product.name,
      description: product.metaDescription || product.description.slice(0, 158),
      images: [mainImg],
      type: "website",
    },
  };
}

async function ProductDetailContent({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const product = await getEnrichedProductBySlug(slug);
  if (!product) notFound();

  const [reviews, relatedAll] = await Promise.all([
    prisma.review.findMany({
      where: { productId: product.id, status: ReviewStatus.APPROVED },
      orderBy: { createdAt: "desc" },
    }),
    getEnrichedProducts({ categorySlug: product.category.slug, take: 6 }),
  ]);

  const related = relatedAll.filter((p) => p.id !== product.id).slice(0, 4);

  return (
    <ProductDetailClient
      product={product}
      reviews={reviews.map((r) => ({
        id: r.id,
        authorName: r.authorName,
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        isVerifiedPurchase: r.isVerifiedPurchase,
        createdAt: r.createdAt.toISOString(),
      }))}
      relatedProducts={related}
    />
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <StorefrontShell>
      <Suspense fallback={<ProductDetailSkeleton />}>
        <ProductDetailContent params={params} />
      </Suspense>
    </StorefrontShell>
  );
}
