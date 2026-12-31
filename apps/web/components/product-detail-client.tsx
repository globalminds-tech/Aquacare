"use client";

import * as React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Eye,
  Heart,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  Wrench,
} from "lucide-react";
import { formatINR, formatViewCount } from "@aquacare/ui/lib/format";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Textarea } from "@aquacare/ui/components/ui/textarea";
import { useStorefront } from "@/components/storefront-context";
import { ProductCard } from "@/components/product-card";
import { ProductShareButton } from "@/components/product-share-button";
import { ProductWhatsAppButton } from "@/components/product-whatsapp-button";
import { CountdownTimer } from "@/components/countdown-timer";
import type { EnrichedProduct } from "@/lib/catalog";

type PublicReview = {
  id: string;
  authorName: string;
  rating: number;
  title: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
};

export function ProductDetailClient({
  product,
  reviews,
  relatedProducts,
}: {
  product: EnrichedProduct;
  reviews: PublicReview[];
  relatedProducts: EnrichedProduct[];
}) {
  const { addToCart, toggleWishlist, wishlistIds, showToast } = useStorefront();

  const [activeImg, setActiveImg] = React.useState(0);
  const [qty, setQty] = React.useState(1);
  const [viewCount, setViewCount] = React.useState(product.viewCount);
  const [recentlyViewed, setRecentlyViewed] = React.useState<
    Array<{ slug: string; name: string; price: number; image: string }>
  >([]);

  // Review form
  const [rName, setRName] = React.useState("");
  const [rRating, setRRating] = React.useState(5);
  const [rTitle, setRTitle] = React.useState("");
  const [rComment, setRComment] = React.useState("");
  const [rSubmitting, setRSubmitting] = React.useState(false);

  const isWished = wishlistIds.includes(product.id);
  const outOfStock = product.stock.availableStock <= 0;
  const images =
    product.images.length > 0
      ? product.images
      : [{ id: "0", url: "/demo/products/ro-royal.svg", altText: product.name, sortOrder: 0 }];

  // Deduplicated 24h view counter + Recently Viewed
  React.useEffect(() => {
    fetch(`/api/products/${product.id}/view`, { method: "POST" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (typeof d?.viewCount === "number") setViewCount(d.viewCount);
      })
      .catch(() => { });

    try {
      const key = "aquacare_recent_views";
      const prev = JSON.parse(localStorage.getItem(key) || "[]") as Array<{
        slug: string;
        name: string;
        price: number;
        image: string;
      }>;
      const filteredRecent = prev.filter((x) => x.slug !== product.slug).slice(0, 4);
      queueMicrotask(() => setRecentlyViewed(filteredRecent));
      const updated = [
        {
          slug: product.slug,
          name: product.name,
          price: product.pricing.effectivePrice,
          image: images[0]?.url || "/demo/products/ro-royal.svg",
        },
        ...prev.filter((x) => x.slug !== product.slug),
      ].slice(0, 6);
      localStorage.setItem(key, JSON.stringify(updated));
    } catch { }
  }, [product.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleAddToCart() {
    if (outOfStock) return;
    await addToCart(product.id, {
      quantity: qty,
      itemMeta: {
        name: product.name,
        brand: product.brand.name,
        category: product.category.name,
        price: product.pricing.effectivePrice,
      },
    });
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    setRSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          authorName: rName,
          rating: rRating,
          title: rTitle,
          comment: rComment,
        }),
      });
      const d = await res.json();
      if (res.ok) {
        showToast(d.message || "Review submitted for approval!");
        setRName("");
        setRTitle("");
        setRComment("");
      } else {
        showToast(d.error || "Could not submit review", "error");
      }
    } finally {
      setRSubmitting(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 md:pb-12 w-full space-y-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-primary">Home</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-primary">Shop</Link>
        <span>/</span>
        <Link href={`/brands/${product.brand.slug}`} className="hover:text-primary">{product.brand.name}</Link>
        <span>/</span>
        <span className="text-foreground font-semibold truncate">{product.name}</span>
      </nav>

      {/* Main Two-Column Product Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Image Gallery */}
        <div className="lg:col-span-5">
          <div className="w-full max-w-[380px] sm:max-w-[400px] mx-auto space-y-3">
            <div className="relative w-full rounded-2xl border border-border/80 bg-white overflow-hidden shadow-xs">
              <div className="absolute top-3 right-3 z-20">
                <ProductShareButton
                  productName={product.name}
                  productSlug={product.slug}
                  effectivePrice={product.pricing.effectivePrice}
                />
              </div>
              <img
                src={images[activeImg]?.url}
                alt={images[activeImg]?.altText || product.name}
                className="w-full h-auto block"
              />
            </div>

            {images.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto px-1 py-1">
                {images.map((img, i) => (
                  <button
                    key={img.id || i}
                    type="button"
                    onClick={() => setActiveImg(i)}
                    className={`size-16 rounded-xl border border-border/70 bg-white overflow-hidden shrink-0 transition-all ${i === activeImg ? "ring-2 ring-primary border-primary" : "opacity-80 hover:opacity-100"
                      }`}
                  >
                    <img src={img.url} alt={img.altText} className="h-full w-full object-contain" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Buy Box */}
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link href={`/brands/${product.brand.slug}`}>
                <Badge variant="aqua">{product.brand.name}</Badge>
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary">
                <Eye className="size-3.5" />
                {formatViewCount(viewCount)} views
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-1 font-bold text-foreground">
                <Star
                  className={`size-4 ${product.reviewCount > 0
                    ? "fill-amber-400 text-amber-400"
                    : "text-muted-foreground/50"
                    }`}
                />
                {product.avgRating > 0 ? product.avgRating.toFixed(1) : "0.0"}
              </span>
              <span className="text-muted-foreground">({product.reviewCount} reviews)</span>
              <span className="text-muted-foreground">·</span>
              <span className="font-mono text-xs text-muted-foreground">SKU: {product.sku}</span>
            </div>
          </div>

          {/* Price Block */}
          <div className="aqua-card p-5 space-y-3 bg-gradient-to-br from-white to-[#F2F8FF]">
            {product.pricing.baseSellingPrice >= 8 && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 space-y-0.5">
                <p className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Pay just <span className="text-emerald-700">₹500</span> now
                </p>
                <p className="text-xs sm:text-sm font-medium text-foreground">
                  Balance in easy EMI:{" "}
                  <span className="font-bold text-red-600">
                    {formatINR(product.pricing.baseSellingPrice / 8)}/month
                  </span>
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-extrabold text-foreground">
                {formatINR(product.pricing.effectivePrice)}
              </span>
              {product.pricing.discountAmount > 0 && (
                <>
                  <span className="text-base text-muted-foreground">
                    MRP <span className="line-through">{formatINR(product.pricing.mrp)}</span>
                  </span>
                  <Badge variant="success">
                    {product.pricing.discountPercent}% OFF · Save {formatINR(product.pricing.discountAmount)}
                  </Badge>
                </>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Inclusive of {product.taxPercent}% GST · Eligible for GST Tax Invoice
            </p>

            {product.pricing.activeOffer && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Badge variant="success">{product.pricing.activeOffer.title}</Badge>
                {product.pricing.activeOffer.isFlashSale && (
                  <CountdownTimer endsAt={product.pricing.activeOffer.endsAt} />
                )}
              </div>
            )}

            {/* Stock Status */}
            <div className="pt-1">
              {outOfStock ? (
                <Badge variant="destructive">Currently Out of Stock</Badge>
              ) : product.stock.status === "LOW_STOCK" ? (
                <Badge variant="warning">
                  Hurry! Only {product.stock.availableStock} left in stock
                </Badge>
              ) : (
                <Badge variant="success">In Stock — Ready for Same/Next-Day Dispatch</Badge>
              )}
            </div>
          </div>

          {/* Qty & CTAs */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-full border border-border bg-white px-2 h-11">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3 text-base font-bold"
              >
                -
              </button>
              <span className="px-3 text-sm font-bold">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(Math.max(1, product.stock.availableStock), q + 1))}
                className="px-3 text-base font-bold"
              >
                +
              </button>
            </div>

            <Button
              onClick={handleAddToCart}
              disabled={outOfStock}
              className="flex-1 min-w-[130px] h-11 rounded-full px-4 text-sm font-bold gap-2"
            >
              <ShoppingCart className="size-4" />
              {outOfStock ? "Out of Stock" : "Add to Cart"}
            </Button>

            <ProductWhatsAppButton
              product={product}
              size="md"
              className="flex-1 sm:flex-none h-11 px-4 text-sm"
            />

            <Button
              type="button"
              variant="outline"
              onClick={() => toggleWishlist(product.id)}
              className="h-11 rounded-full px-4 gap-1.5"
            >
              <Heart className={`size-4 ${isWished ? "fill-destructive text-destructive" : ""}`} />
              Save
            </Button>
          </div>

          {/* Service Perks */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-xl border border-border bg-white p-3 flex items-center gap-2">
              <Truck className="size-4 text-primary shrink-0" />
              <span>Free Pan-India Delivery (₹999+)</span>
            </div>
            <div className="rounded-xl border border-border bg-white p-3 flex items-center gap-2">
              <Wrench className="size-4 text-success shrink-0" />
              <span>{product.installationInfo || "Free Standard Installation"}</span>
            </div>
            <div className="rounded-xl border border-border bg-white p-3 flex items-center gap-2">
              <ShieldCheck className="size-4 text-accent shrink-0" />
              <span>{product.warrantyText || "Official Brand Warranty"}</span>
            </div>
          </div>

          <p className="text-sm text-foreground/90 leading-relaxed">{product.description}</p>
        </div>
      </div>

      {/* Specs, Features & What's in the Box */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="aqua-card p-6 space-y-3">
          <h2 className="text-lg font-extrabold">Technical Specifications</h2>
          <dl className="divide-y divide-border text-sm">
            <div className="py-2 flex justify-between gap-2">
              <dt className="text-muted-foreground">Brand</dt>
              <dd className="font-semibold">{product.brand.name}</dd>
            </div>
            <div className="py-2 flex justify-between gap-2">
              <dt className="text-muted-foreground">Category</dt>
              <dd className="font-semibold text-right">{product.category.name}</dd>
            </div>
            {product.attributes.map((a) => (
              <div key={a.attributeId} className="py-2 flex justify-between gap-2">
                <dt className="text-muted-foreground">{a.name}</dt>
                <dd className="font-semibold text-right">{a.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="aqua-card p-6 space-y-3">
          <h2 className="text-lg font-extrabold">Key Features</h2>
          <ul className="space-y-2.5 text-sm">
            {product.features.map((f, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="size-4 text-success shrink-0 mt-0.5" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="aqua-card p-6 space-y-3">
          <h2 className="text-lg font-extrabold">What&apos;s in the Box &amp; Warranty</h2>
          <ul className="space-y-2 text-sm list-disc pl-5 text-foreground/90">
            {product.whatsInBox.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
          {product.warrantyText && (
            <div className="mt-3 rounded-xl bg-secondary p-3 text-xs">
              <p className="font-bold text-primary">Warranty Coverage</p>
              <p className="mt-1 text-foreground/85">{product.warrantyText}</p>
            </div>
          )}
        </div>
      </div>

      {/* Product FAQs */}
      {product.faqs.length > 0 && (
        <section className="aqua-card p-6 space-y-4">
          <h2 className="text-xl font-extrabold">Frequently Asked Questions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {product.faqs.map((faq) => (
              <div key={faq.id} className="rounded-xl border border-border p-4 space-y-1.5">
                <p className="font-bold text-sm text-foreground">{faq.question}</p>
                <p className="text-sm text-muted-foreground">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Customer Reviews + Form */}
      <section id="reviews" className="scroll-mt-28 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 aqua-card p-6 space-y-4">
          <h2 className="text-xl font-extrabold">
            Verified Customer Reviews ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-muted-foreground">No reviews yet. Be the first to review this purifier!</p>
          ) : (
            <div className="space-y-3">
              {reviews.map((r) => (
                <div key={r.id} className="rounded-xl border border-border p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm">{r.authorName}</span>
                      {r.isVerifiedPurchase && <Badge variant="success">Verified Buyer</Badge>}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold">
                      <Star className="size-3.5 fill-amber-400 text-amber-400" />
                      {r.rating}/5
                    </span>
                  </div>
                  {r.title && <p className="text-sm font-semibold">{r.title}</p>}
                  <p className="text-sm text-muted-foreground">{r.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 aqua-card p-6 space-y-4">
          <h3 className="text-lg font-extrabold">Write a Product Review</h3>
          <form onSubmit={submitReview} className="space-y-3">
            <Input
              required
              placeholder="Your Name"
              value={rName}
              onChange={(e) => setRName(e.target.value)}
            />
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium">Rating:</span>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRRating(n)}
                  className="p-1"
                >
                  <Star
                    className={`size-5 ${n <= rRating ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`}
                  />
                </button>
              ))}
            </div>
            <Input
              placeholder="Review Headline (optional)"
              value={rTitle}
              onChange={(e) => setRTitle(e.target.value)}
            />
            <Textarea
              required
              rows={3}
              placeholder="Share water taste, TDS performance & installation experience..."
              value={rComment}
              onChange={(e) => setRComment(e.target.value)}
            />
            <Button type="submit" disabled={rSubmitting} className="w-full">
              {rSubmitting ? "Submitting..." : "Submit Review"}
            </Button>
          </form>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold">Related Water Purifiers</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold">Recently Viewed</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {recentlyViewed.map((rv) => (
              <Link
                key={rv.slug}
                href={`/products/${rv.slug}`}
                className="aqua-card p-3 flex items-center gap-3 hover:border-primary"
              >
                <img src={rv.image} alt={rv.name} className="h-11 w-12 rounded-lg object-cover shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{rv.name}</p>
                  <p className="text-xs font-extrabold text-primary">{formatINR(rv.price)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Add-to-Cart Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 md:hidden border-t border-border bg-white/95 backdrop-blur px-4 py-2.5 flex items-center justify-between gap-3 shadow-lg">
        <div>
          <p className="text-base font-extrabold text-foreground">
            {formatINR(product.pricing.effectivePrice)}
          </p>
          <p className="text-[11px] text-success font-semibold">
            {outOfStock ? "Out of stock" : "Free Delivery & Install"}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Button onClick={handleAddToCart} disabled={outOfStock} size="sm" className="rounded-full px-3.5 h-9 text-xs">
            {outOfStock ? "Out of Stock" : "Add to Cart"}
          </Button>
          <ProductWhatsAppButton product={product} size="sm" />
        </div>
      </div>
    </div>
  );
}
