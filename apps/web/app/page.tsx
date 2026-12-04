import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Headphones,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { prisma } from "@aquacare/db";
import { StorefrontShell } from "@/components/storefront-shell";
import { HomeSkeleton } from "@/components/page-skeletons";
import { BrandsCarousel } from "@/components/brands-carousel";
import { HeroCarousel } from "@/components/hero-carousel";
import { ProductCard } from "@/components/product-card";
import { CountdownTimer } from "@/components/countdown-timer";
import { TestimonialsSection } from "@/components/testimonials-section";
import { getEnrichedProducts, getSiteSettingsMap } from "@/lib/catalog";

async function HomeContent() {
  await connection();
  const now = new Date();
  const [banners, brands, categories, allProducts, testimonials, settings] = await Promise.all([
    prisma.banner.findMany({
      where: {
        isActive: true,
        OR: [{ startsAt: null }, { startsAt: { lte: now } }],
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),
    prisma.brand.findMany({
      where: { isActive: true, showInTopBrands: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    }),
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

  const whatsappDigits = (settings.company?.whatsapp || "917810002366").replace(/\D/g, "");

  const offerProducts = allProducts.filter((p) => p.pricing.hasOffer).slice(0, 8);
  const flashOfferEndsAt = offerProducts.find((p) => p.pricing.activeOffer?.isFlashSale)
    ?.pricing.activeOffer?.endsAt;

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
      {/* 1. Slide-style Hero Banner Carousel */}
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

      {/* 2. TOP BRANDS Strip */}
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

      {/* 3. Offers & Discounted Products */}
      {offerProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                Offers &amp; Flash Deals
              </h2>
              {flashOfferEndsAt && <CountdownTimer endsAt={flashOfferEndsAt} />}
            </div>
            <Link
              href="/offers"
              className="inline-flex items-center gap-1 rounded-full border border-border bg-white px-4 py-1.5 text-xs font-bold text-primary hover:bg-primary hover:text-white transition-colors"
            >
              View All Offers <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {offerProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* 4. Popular / Best-Selling Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full">
        <div className="flex items-center justify-between gap-3 mb-5">
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Popular &amp; Best-Selling Purifiers
          </h2>
          <Link
            href="/shop?sort=popularity"
            className="inline-flex items-center gap-1 rounded-full border border-border bg-white px-4 py-1.5 text-xs font-bold text-primary hover:bg-primary hover:text-white transition-colors"
          >
            View All Products <ArrowRight className="size-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {popularProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* 5. Shop by Category */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 w-full">
        <div className="text-center mb-7 sm:mb-9">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Shop by Category
          </h2>
        </div>

        <div className="max-w-5xl mx-auto flex flex-wrap justify-center gap-3.5 sm:gap-4">
          {categories.map((cat) => {
            const imgSrc = cat.imageUrl || categoryFallbackImg.get(cat.id);

            return (
              <Link
                key={cat.id}
                href={`/shop?category=${cat.slug}`}
                className="group w-[calc(50%-0.45rem)] sm:w-[172px] lg:w-[186px] rounded-2xl border border-border/80 bg-white overflow-hidden flex flex-col items-center text-center shadow-[0_4px_18px_-6px_rgba(10,18,161,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-[0_10px_28px_-6px_rgba(14,165,233,0.22)]"
              >
                <div className="aspect-square w-full bg-[#F8FBFF] border-b border-border/60 flex items-center justify-center overflow-hidden">
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={cat.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <span className="font-bold text-xs text-primary px-3 text-center">
                      {cat.name}
                    </span>
                  )}
                </div>

                <div className="px-3 py-2.5 sm:px-3.5 sm:py-3 w-full flex-1 flex items-center justify-center">
                  <p className="text-xs sm:text-sm font-bold text-foreground leading-snug line-clamp-2 group-hover:text-primary transition-colors w-full">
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
      </section>

      {/* 6. Why Choose Us (Trust Badges + Expert Help Banner) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { icon: CheckCircle2, title: "100% Genuine", sub: "Factory-sealed authorized units" },
            { icon: Award, title: "Official Warranty", sub: "1 to 3 Yr brand coverage" },
            { icon: Wrench, title: "Free Installation", sub: "Within 24–48 hrs of delivery" },
            { icon: Headphones, title: "Service Support", sub: "AMC & TDS check assistance" },
            { icon: ShieldCheck, title: "Secure Payment", sub: "Razorpay, UPI & COD available" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="aqua-card p-4 flex flex-col items-start gap-2">
                <div className="rounded-xl bg-secondary p-2.5 text-primary">
                  <Icon className="size-5" />
                </div>
                <p className="font-bold text-sm">{item.title}</p>
                <p className="text-xs text-muted-foreground">{item.sub}</p>
              </div>
            );
          })}
        </div>

        <div className="aqua-navy-gradient rounded-3xl p-6 sm:p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-white/15 p-3.5 shrink-0">
              <Headphones className="size-8 text-sky-300" />
            </div>
            <div>
              <h3 className="text-xl sm:text-2xl font-extrabold">
                Not sure whether you need RO, UV, or Alkaline?
              </h3>
              <p className="text-sm text-sky-100 mt-1">
                Talk to our water purification engineers for free TDS advice and commercial RO quotes.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/contact"
              className="rounded-full bg-success hover:bg-[#258220] px-6 py-3 text-sm font-bold text-white shadow-md transition-colors"
            >
              Get Expert Advice →
            </Link>
            <a
              href={`https://wa.me/${whatsappDigits}`}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-white text-primary px-5 py-3 text-sm font-bold hover:bg-sky-50 transition-colors"
            >
              WhatsApp Us
            </a>
          </div>
        </div>
      </section>

      {/* 7. Video Reels & Text Testimonials */}
      <TestimonialsSection
        items={testimonials.map((t) => ({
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
      <Suspense fallback={<HomeSkeleton />}>
        <HomeContent />
      </Suspense>
    </StorefrontShell>
  );
}
