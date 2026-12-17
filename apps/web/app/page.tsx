import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { prisma, resolveInstagramPermalink } from "@aquacare/db";
import { Skeleton } from "@aquacare/ui/components/ui/skeleton";
import { StorefrontShell } from "@/components/storefront-shell";
import { HomeSkeleton } from "@/components/page-skeletons";
import { BrandsCarousel } from "@/components/brands-carousel";
import { ExpertGuidanceSection } from "@/components/expert-guidance-section";
import { HeroCarousel } from "@/components/hero-carousel";
import { ProductCard } from "@/components/product-card";
import { TestimonialsSection } from "@/components/testimonials-section";
import { TrustHighlightMarquee } from "@/components/trust-highlight-marquee";
import { getEnrichedProducts, getSiteSettingsMap } from "@/lib/catalog";

async function HeroSection() {
  "use cache";
  cacheLife("minutes");
  const now = new Date();
  const banners = await prisma.banner.findMany({
    where: {
      isActive: true,
      OR: [{ startsAt: null }, { startsAt: { lte: now } }],
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return (
    <HeroCarousel
      slides={banners.map((b) => ({
        id: b.id,
        title: b.title,
        subtitle: b.subtitle,
        imageUrl: b.imageUrl,
        positionX: b.positionX,
        positionY: b.positionY,
        ctaText: b.ctaText,
        ctaUrl: b.ctaUrl,
      }))}
    />
  );
}

async function TopBrandsSection() {
  "use cache";
  cacheLife("minutes");
  const brands = await prisma.brand.findMany({
    where: { isActive: true, showInTopBrands: true },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
  });

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-4 w-full">
      <div className="flex items-center justify-between mb-2.5">
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">Top Brands</h2>
        <Link href="/brands" className="text-xs sm:text-sm font-bold text-primary hover:underline flex items-center gap-1">
          All Brands <ArrowRight className="size-4" />
        </Link>
      </div>

      <BrandsCarousel
        brands={brands.map((b) => ({
          id: b.id,
          name: b.name,
          slug: b.slug,
          logoUrl: b.logoUrl,
        }))}
      />
    </section>
  );
}

async function HomeContent() {
  await connection();
  const [categories, allProducts, testimonials, settings] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true, parentId: null },
      orderBy: { displayOrder: "asc" },
    }),
    getEnrichedProducts(),
    prisma.testimonial.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    getSiteSettingsMap(),
  ]);

  const resolvedTestimonials = await Promise.all(
    testimonials.map(async (t) => ({
      ...t,
      embedUrl:
        t.platform === "INSTAGRAM" && t.embedUrl
          ? await resolveInstagramPermalink(t.embedUrl)
          : t.embedUrl,
    }))
  );

  const popularProducts = [...allProducts]
    .sort((a, b) => b.unitsSoldCount + b.viewCount - (a.unitsSoldCount + a.viewCount))
    .slice(0, 8);

  const categoryFallbackImg = new Map<string, string>();
  for (const p of allProducts) {
    if (!categoryFallbackImg.has(p.categoryId) && p.images[0]?.url) {
      categoryFallbackImg.set(p.categoryId, p.images[0].url);
    }
  }

  return (
    <>
      {/* 3. Popular / Best-Selling Products */}
      <section className="w-full pt-2 pb-4">
        <div className="w-full bg-gradient-to-b from-[#eaf5ff] via-[#eef7ff] to-[#e2f1ff] border-y border-sky-200/60 py-8 sm:py-11">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full">
            <div className="flex items-center justify-between gap-3 mb-5">
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                Popular &amp; Best-Selling Purifiers
              </h2>
              <Link
                href="/shop?sort=popularity"
                className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-full border border-border bg-white px-3.5 sm:px-4 py-1.5 text-xs font-bold text-primary hover:bg-primary hover:text-white transition-colors"
              >
                View All <ArrowRight className="size-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {popularProducts.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  fullBleedImage
                  className="overflow-hidden rounded-2xl bg-white border border-sky-100/90 shadow-xs"
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Expert Guidance Section (below Popular Products) */}
      <ExpertGuidanceSection
        company={settings.company}
        settings={settings.expertGuidance}
      />

      {/* 5. Shop by Category */}
      <section className="w-full pt-6 pb-4">
        <div className="w-full bg-gradient-to-b from-[#eaf5ff] via-[#eef7ff] to-[#e2f1ff] border-y border-sky-200/60 py-6 sm:py-11">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full">
            <div className="text-center mb-5 sm:mb-9">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                Shop by Category
              </h2>
            </div>

            <div className="flex flex-wrap justify-center gap-3 sm:gap-4 max-w-[92%] sm:max-w-none mx-auto">
              {categories.map((cat) => {
                const imgSrc = cat.imageUrl || categoryFallbackImg.get(cat.id);

                return (
                  <Link
                    key={cat.id}
                    href={`/shop?category=${cat.slug}`}
                    className="category-glass-card group w-[calc((100%-0.75rem)/2)] sm:w-[calc((100%-2rem)/3)] md:w-[calc((100%-3rem)/4)] lg:w-[calc((100%-5rem)/6)] rounded-xl sm:rounded-2xl overflow-hidden flex flex-col items-center text-center transition-all duration-200 hover:-translate-y-0.5"
                  >
                    <div className="relative aspect-[5/4] sm:aspect-square w-full bg-[#F8FBFF]/80 border-b border-sky-200/45 flex items-center justify-center overflow-hidden">
                      {imgSrc ? (
                        <Image
                          src={imgSrc}
                          alt=""
                          fill
                          sizes="(max-width: 640px) 46vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 17vw"
                          unoptimized={imgSrc.startsWith("data:") || imgSrc.endsWith(".svg")}
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <span className="font-bold text-xs text-primary px-3 text-center">
                          {cat.name}
                        </span>
                      )}
                    </div>

                    <div className="px-2.5 py-2 sm:px-3.5 sm:py-3 w-full flex-1 flex items-center justify-center">
                      <p className="text-[11px] sm:text-sm font-bold text-foreground leading-snug line-clamp-2 group-hover:text-primary transition-colors w-full">
                        {cat.name}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>

            <div className="text-center mt-6">
              <Link
                href="/shop"
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-primary hover:underline"
              >
                Explore Full Catalog <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Scrolling Highlights & Key Stats Band (above Reels section) */}
      <TrustHighlightMarquee
        reviews={resolvedTestimonials
          .filter((t) => Boolean(t.quote))
          .map((t) => ({
            id: t.id,
            authorName: t.authorName,
            quote: t.quote!,
            rating: t.rating,
          }))}
      />

      {/* 8. Video Reels & Text Testimonials */}
      <TestimonialsSection
        items={resolvedTestimonials.map((t) => ({
          id: t.id,
          platform: t.platform,
          embedUrl: t.embedUrl,
          authorName: t.authorName,
          authorRole: t.authorRole,
          rating: t.rating,
          quote: t.quote,
          thumbnailUrl: t.thumbnailUrl,
        }))}
      />
    </>
  );
}

export default function HomePage() {
  return (
    <StorefrontShell>
      <Suspense fallback={<Skeleton className="w-full aspect-[1903/595] min-h-[160px] sm:min-h-0 rounded-none" />}>
        <HeroSection />
      </Suspense>
      <Suspense fallback={<div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-4 w-full"><Skeleton className="h-28 w-full rounded-2xl" /></div>}>
        <TopBrandsSection />
      </Suspense>
      <Suspense fallback={<HomeSkeleton />}>
        <HomeContent />
      </Suspense>
    </StorefrontShell>
  );
}

