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

  return (
    <article
      className={`group aqua-card overflow-hidden transition-all hover:-translate-y-0.5 hover:border-primary/40 flex ${
        layout === "list" ? "flex-col sm:flex-row" : "flex-col"
      }`}
    >
      {/* Image + Top Badges */}
      <div
        className={`relative bg-gradient-to-b from-[#F8FBFF] to-white p-4 flex items-center justify-center ${
          layout === "list" ? "sm:w-56 shrink-0" : "h-52"
        }`}
      >
        <div className="absolute left-3 top-3 z-10 flex flex-wrap gap-1">
          {product.pricing.discountPercent > 0 && (
            <Badge variant="destructive" className="text-[10px]">
              {product.pricing.discountPercent}% OFF
            </Badge>
          )}
          {product.isPopular && (
            <Badge variant="success" className="text-[10px]">
              Best Seller
            </Badge>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label="Toggle wishlist"
          className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-1.5 border border-border shadow-xs hover:scale-105 transition-transform"
        >
          <Heart
            className={`size-4 ${isWished ? "fill-destructive text-destructive" : "text-muted-foreground"}`}
          />
        </button>

        <Link href={`/products/${product.slug}`} className="block h-full w-full flex items-center justify-center">
          <img
            src={mainImg}
            alt={product.images[0]?.altText || product.name}
            loading="lazy"
            className="max-h-40 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
          />
        </Link>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between p-4 gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <Link
              href={`/brands/${product.brand.slug}`}
              className="font-bold uppercase tracking-wider text-primary hover:underline"
            >
              {product.brand.name}
            </Link>
            <span
              className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 font-semibold text-primary"
              title={`${product.viewCount} product views`}
            >
              <Eye className="size-3" />
              {formatViewCount(product.viewCount)}
            </span>
          </div>

          <Link href={`/products/${product.slug}`} className="block">
            <h3 className="text-sm font-bold leading-snug text-foreground line-clamp-2 group-hover:text-primary transition-colors">
              {product.name}
            </h3>
          </Link>

          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-foreground">
              <Star className="size-3.5 fill-amber-400 text-amber-400" />
              {product.avgRating > 0 ? product.avgRating.toFixed(1) : "4.8"}
              <span className="text-muted-foreground font-normal">({product.reviewCount})</span>
            </span>
            {outOfStock ? (
              <span className="text-[11px] font-semibold text-destructive">Out of Stock</span>
            ) : product.stock.status === "LOW_STOCK" ? (
              <span className="text-[11px] font-semibold text-amber-600">
                Only {product.stock.availableStock} left
              </span>
            ) : (
              <span className="text-[11px] font-semibold text-success">In Stock</span>
            )}
          </div>
        </div>

        {/* Price + Action */}
        <div className="space-y-2.5 pt-2 border-t border-border/70">
          <div className="flex items-baseline flex-wrap gap-2">
            <span className="text-lg font-extrabold text-foreground">
              {formatINR(product.pricing.effectivePrice)}
            </span>
            {product.pricing.discountAmount > 0 && (
              <>
                <span className="text-xs line-through text-muted-foreground">
                  {formatINR(product.pricing.mrp)}
                </span>
                <span className="text-[11px] font-semibold text-success">
                  Save {formatINR(product.pricing.discountAmount)}
                </span>
              </>
            )}
          </div>

          <Button
            onClick={onAdd}
            disabled={outOfStock || adding}
            className="w-full h-9 rounded-full font-semibold gap-1.5"
          >
            <ShoppingCart className="size-3.5" />
            {outOfStock ? "Out of Stock" : adding ? "Adding..." : "Add to Cart"}
          </Button>
        </div>
      </div>
    </article>
  );
}
