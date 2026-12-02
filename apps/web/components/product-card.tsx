"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Heart, ShoppingCart } from "lucide-react";
import { formatINR } from "@aquacare/ui/lib/format";
import { Badge } from "@aquacare/ui/components/ui/badge";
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
  const [added, setAdded] = React.useState(false);
  const [isHovering, setIsHovering] = React.useState(false);
  const [hasHovered, setHasHovered] = React.useState(false);
  const [activeImgIdx, setActiveImgIdx] = React.useState(0);

  const isWished = wishlistIds.includes(product.id);
  const imageList =
    product.images.length > 0
      ? product.images
      : [{ id: "fallback", url: "/demo/products/ro-royal.svg", altText: product.name, sortOrder: 0 }];
  const outOfStock = product.stock.availableStock <= 0;

  React.useEffect(() => {
    if (!isHovering || imageList.length <= 1) return;
    const timer = setInterval(() => {
      setActiveImgIdx((prev) => (prev + 1) % imageList.length);
    }, 1100);
    return () => clearInterval(timer);
  }, [isHovering, imageList.length]);

  async function onAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock || adding) return;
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
      setAdded(true);
      setTimeout(() => setAdded(false), 1200);
    } finally {
      setAdding(false);
    }
  }

  return (
    <article
      className={`group flex ${layout === "list" ? "flex-col sm:flex-row gap-4 items-start" : "flex-col"
        }`}
    >
      {/* Standalone Rounded Product Image Card */}
      <div
        onMouseEnter={() => {
          setHasHovered(true);
          setIsHovering(true);
          if (imageList.length > 1) setActiveImgIdx(1);
        }}
        onMouseLeave={() => {
          setIsHovering(false);
          setActiveImgIdx(0);
        }}
        className={`relative overflow-hidden rounded-2xl shadow-xs transition-all group-hover:shadow-md ${layout === "list"
          ? "aspect-[11/10] w-full sm:w-56 shrink-0"
          : "aspect-[11/10] w-full"
          }`}
      >
        {/* Top-left compact badge */}
        <div className="absolute left-2.5 top-2.5 z-10 flex flex-wrap gap-1 max-w-[calc(100%-5.75rem)]">
          {outOfStock ? (
            <Badge variant="destructive" className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold shadow-xs">
              Out of Stock
            </Badge>
          ) : product.pricing.discountPercent > 0 ? (
            <Badge variant="destructive" className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold shadow-xs">
              {product.pricing.discountPercent}% OFF
            </Badge>
          ) : product.isPopular ? (
            <Badge variant="success" className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold shadow-xs">
              New
            </Badge>
          ) : null}
        </div>

        {/* Top-right Trolley Add-to-Cart + Wishlist Icon Buttons */}
        <div className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={onAdd}
            disabled={outOfStock || adding}
            aria-label={outOfStock ? "Out of stock" : "Add to cart"}
            title={outOfStock ? "Out of Stock" : "Add to Cart"}
            className={`rounded-full bg-white/95 backdrop-blur-xs size-8 sm:size-9 flex items-center justify-center shadow-xs transition-transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed ${added ? "text-success" : "text-foreground hover:text-primary"
              }`}
          >
            {added ? (
              <Check className="size-4" />
            ) : (
              <ShoppingCart className={`size-4 ${adding ? "animate-pulse text-primary" : ""}`} />
            )}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWishlist(product.id);
            }}
            aria-label="Toggle wishlist"
            title="Save to wishlist"
            className="rounded-full bg-white/95 backdrop-blur-xs size-8 sm:size-9 flex items-center justify-center shadow-xs hover:scale-105 transition-transform"
          >
            <Heart
              className={`size-4 ${isWished ? "fill-destructive text-destructive" : "text-foreground/80"}`}
            />
          </button>
        </div>

        <Link href={`/products/${product.slug}`} className="relative block h-full w-full">
          {(hasHovered ? imageList : imageList.slice(0, 1)).map((img, i) => (
            <img
              key={img.id || i}
              src={img.url}
              alt={img.altText || product.name}
              loading={i === 0 ? "lazy" : "eager"}
              className={`absolute inset-0 h-full w-full object-cover transition-all duration-300 group-hover:scale-105 ${
                i === activeImgIdx ? "opacity-100" : "opacity-0"
              }`}
            />
          ))}
        </Link>
      </div>

      {/* Minimal Below-Card Title & Price */}
      <div className={`flex flex-col gap-1 ${layout === "list" ? "flex-1 py-1" : "pt-2.5 px-0.5"}`}>
        <Link href={`/products/${product.slug}`} className="block">
          <h3 className="text-[13px] sm:text-sm font-medium leading-snug text-foreground line-clamp-2 group-hover:text-primary transition-colors">
            {product.name}
          </h3>
        </Link>

        <div className="flex items-baseline gap-2">
          <span className="text-sm sm:text-[15px] font-bold text-foreground">
            {formatINR(product.pricing.effectivePrice)}
          </span>
          {product.pricing.discountAmount > 0 && (
            <span className="text-xs line-through text-muted-foreground">
              {formatINR(product.pricing.mrp)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
