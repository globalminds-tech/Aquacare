"use client";

import * as React from "react";
import Link from "next/link";
import { Eye, Heart, ShoppingCart, Star } from "lucide-react";
import { formatINR, formatViewCount } from "@aquacare/ui/lib/format";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Button } from "@aquacare/ui/components/ui/button";
import { useStorefront } from "@/components/storefront-context";
import type { EnrichedProduct } from "@/lib/catalog";

export function ProductCard({
  product,
  layout = "grid",
}: {
  product: EnrichedProduct;
  layout?: "grid" | "list";
}) {
  const { addToCart, toggleWishlist, wishlistIds } = useStorefront();
  const [adding, setAdding] = React.useState(false);

  const isWished = wishlistIds.includes(product.id);
  const mainImg = product.images[0]?.url || "/demo/products/ro-royal.svg";
  const outOfStock = product.stock.availableStock <= 0;

  async function onAdd(e: React.MouseEvent) {
    e.preventDefault();
    if (outOfStock) return;
    setAdding(true);
    try {
      await addToCart(product.id, {
        quantity: 1,
        itemMeta: {
          name: product.name,
          brand: product.brand.name,
          category: product.category.name,
          price: product.pricing.effectivePrice,
        },
      });
    } finally {
      setAdding(false);
    }
  }

  const ratingText = product.avgRating > 0 ? product.avgRating.toFixed(1) : "4.8";

  return (
    <article
      className={`group aqua-card overflow-hidden transition-all hover:-translate-y-0.5 hover:border-primary/40 flex ${
        layout === "list" ? "flex-col sm:flex-row" : "flex-col"
      }`}
    >
      {/* Full-bleed Product Image + Overlays */}
      <div
        className={`relative overflow-hidden bg-[#F8FBFF] border-border/60 ${
          layout === "list"
            ? "aspect-square sm:aspect-auto sm:w-56 sm:min-h-[210px] shrink-0 border-b sm:border-b-0 sm:border-r"
            : "aspect-square w-full border-b"
        }`}
      >
        <div className="absolute left-2.5 top-2.5 z-10 flex flex-wrap gap-1 max-w-[calc(100%-3.5rem)]">
          {product.pricing.discountPercent > 0 && (
            <Badge variant="destructive" className="px-2 py-0.5 text-[10px] shadow-xs">
              {product.pricing.discountPercent}% OFF
            </Badge>
          )}
          {product.isPopular && (
            <Badge variant="success" className="px-2 py-0.5 text-[10px] shadow-xs">
              Best Seller
            </Badge>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label="Toggle wishlist"
          className="absolute right-2.5 top-2.5 z-10 rounded-full bg-white/90 backdrop-blur-xs p-1.5 border border-border/80 shadow-xs hover:scale-105 transition-transform"
        >
          <Heart
            className={`size-3.5 sm:size-4 ${isWished ? "fill-destructive text-destructive" : "text-muted-foreground"}`}
          />
        </button>

        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <img
            src={mainImg}
            alt={product.images[0]?.altText || product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        {/* Bottom Rating Pill (Reference Grid Style) + Low/Out Stock Alert */}
        <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-10 flex items-center justify-between gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-lg bg-white/95 backdrop-blur-xs px-2 py-0.5 text-[11px] font-bold text-foreground shadow-xs border border-border/70">
            <span>{ratingText}</span>
            <Star className="size-3 fill-success text-success" />
            <span className="font-normal text-muted-foreground">({product.reviewCount})</span>
          </span>

          {outOfStock ? (
            <span className="rounded-lg bg-destructive/95 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
              Out of Stock
            </span>
          ) : product.stock.status === "LOW_STOCK" ? (
            <span className="rounded-lg bg-amber-500/95 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
              {product.stock.availableStock} left
            </span>
          ) : null}
        </div>
      </div>

      {/* Product Details: Brand, Name, Price & Add to Cart */}
      <div className="flex flex-1 flex-col justify-between p-3 sm:p-4 gap-2.5">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px]">
            <Link
              href={`/brands/${product.brand.slug}`}
              className="font-bold uppercase tracking-wider text-primary hover:underline truncate"
            >
              {product.brand.name}
            </Link>
            <span
              className="hidden sm:inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 font-semibold text-primary shrink-0"
              title={`${product.viewCount} product views`}
            >
              <Eye className="size-3" />
              {formatViewCount(product.viewCount)}
            </span>
          </div>

          <Link href={`/products/${product.slug}`} className="block">
            <h3
              className={`text-[13px] sm:text-sm font-bold leading-snug text-foreground line-clamp-2 group-hover:text-primary transition-colors ${
                layout === "grid" ? "min-h-[2.25rem] sm:min-h-[2.5rem]" : ""
              }`}
            >
              {product.name}
            </h3>
          </Link>
        </div>

        {/* Price + Add to Cart */}
        <div className="mt-auto space-y-2.5 pt-2 border-t border-border/70">
          <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
            <span className="text-base sm:text-lg font-extrabold text-foreground">
              {formatINR(product.pricing.effectivePrice)}
            </span>
            {product.pricing.discountAmount > 0 && (
              <>
                <span className="text-[11px] sm:text-xs line-through text-muted-foreground">
                  {formatINR(product.pricing.mrp)}
                </span>
                <span className="text-[11px] font-bold text-success">
                  {product.pricing.discountPercent}% off
                </span>
              </>
            )}
          </div>

          <Button
            onClick={onAdd}
            disabled={outOfStock || adding}
            className="w-full h-8 sm:h-9 rounded-full text-xs sm:text-sm font-semibold gap-1.5"
          >
            <ShoppingCart className="size-3.5" />
            {outOfStock ? "Out of Stock" : adding ? "Adding..." : "Add to Cart"}
          </Button>
        </div>
      </div>
    </article>
  );
}
