"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Eye, Heart, Star } from "lucide-react";
import { formatINR, formatViewCount } from "@aquacare/ui/lib/format";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Button } from "@aquacare/ui/components/ui/button";
import { useStorefront } from "@/components/storefront-context";
import type { EnrichedProduct } from "@/lib/catalog";

type BatchListener = (visible: boolean, delayMs: number) => void;

const BATCH_INTERVAL_MS = 100;
const BATCH_MAX = 4;
const STAGGER_STEP_MS = 120;

const batchListeners = new WeakMap<Element, BatchListener>();
let batchObserver: IntersectionObserver | null = null;
let enterQueue: Element[] = [];
let batchTimer: number | null = null;

function flushEnterBatch() {
  if (batchTimer !== null) {
    window.clearTimeout(batchTimer);
    batchTimer = null;
  }
  if (enterQueue.length === 0) return;

  const batch = enterQueue.splice(0, BATCH_MAX);
  batch.sort((a, b) => {
    const pos = a.compareDocumentPosition(b);
    if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
    if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
    return 0;
  });

  batch.forEach((el, i) => {
    batchListeners.get(el)?.(true, i * STAGGER_STEP_MS);
  });

  if (enterQueue.length > 0) {
    batchTimer = window.setTimeout(flushEnterBatch, BATCH_INTERVAL_MS);
  }
}

function getBatchObserver(): IntersectionObserver | null {
  if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
    return null;
  }
  if (!batchObserver) {
    batchObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!enterQueue.includes(entry.target)) {
              enterQueue.push(entry.target);
            }
          } else {
            enterQueue = enterQueue.filter((el) => el !== entry.target);
            batchListeners.get(entry.target)?.(false, 0);
          }
        }
        if (enterQueue.length >= BATCH_MAX) {
          flushEnterBatch();
        } else if (enterQueue.length > 0 && batchTimer === null) {
          batchTimer = window.setTimeout(flushEnterBatch, BATCH_INTERVAL_MS);
        }
      },
      { threshold: 0.05 }
    );
  }
  return batchObserver;
}

export function ProductCard({
  product,
  layout = "grid",
  className = "",
  fullBleedImage = false,
}: {
  product: EnrichedProduct;
  layout?: "grid" | "list";
  className?: string;
  fullBleedImage?: boolean;
}) {
  const { addToCart, toggleWishlist, wishlistIds } = useStorefront();
  const cardRef = React.useRef<HTMLElement | null>(null);
  const [reveal, setReveal] = React.useState<"hidden" | "visible">("hidden");
  const [staggerDelayMs, setStaggerDelayMs] = React.useState(0);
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
    const el = cardRef.current;
    if (!el) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      el.dataset.reveal = "visible";
      return;
    }

    const observer = getBatchObserver();
    if (!observer) {
      el.dataset.reveal = "visible";
      return;
    }

    batchListeners.set(el, (visible, delayMs) => {
      setStaggerDelayMs(visible ? delayMs : 0);
      setReveal(visible ? "visible" : "hidden");
    });
    observer.observe(el);

    return () => {
      observer.unobserve(el);
      batchListeners.delete(el);
      enterQueue = enterQueue.filter((item) => item !== el);
    };
  }, []);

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
      ref={cardRef}
      data-reveal={reveal}
      style={reveal === "visible" && staggerDelayMs > 0 ? { transitionDelay: `${staggerDelayMs}ms` } : undefined}
      className={`aqua-batch-card group flex ${
        layout === "list" ? "flex-col sm:flex-row gap-4 items-start" : "flex-col h-full"
      } ${className}`}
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
        className={`relative overflow-hidden transition-all ${
          layout === "list"
            ? "aspect-[11/10] w-full sm:w-56 shrink-0 rounded-2xl shadow-xs group-hover:shadow-md"
            : fullBleedImage
              ? "aspect-[11/10] w-full"
              : "aspect-[11/10] w-full rounded-2xl shadow-xs group-hover:shadow-md"
        }`}
      >
        {/* Top-left view count */}
        <div className="absolute left-2.5 top-2.5 z-10 flex items-center max-w-[calc(100%-3.5rem)]">
          <span
            className="inline-flex items-center gap-1 rounded-full bg-white/95 backdrop-blur-xs px-2.5 py-0.5 text-[11px] font-semibold text-primary/80 shadow-xs"
            title={`${product.viewCount.toLocaleString("en-IN")} views`}
            aria-label={`${product.viewCount} views`}
          >
            <Eye className="size-3.5 text-primary/75 shrink-0" />
            <span>{formatViewCount(product.viewCount)}</span>
          </span>
        </div>

        {/* Top-right Wishlist Icon Button */}
        <div className="absolute right-2.5 top-2.5 z-10 flex items-center">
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

        {/* Bottom-left Rating / Reviews Pill */}
        <Link
          href={`/products/${product.slug}#reviews`}
          className="absolute bottom-2.5 left-2.5 z-10 inline-flex items-center gap-1 rounded-md bg-white/95 backdrop-blur-xs px-2 py-0.5 text-[11px] font-medium shadow-xs hover:bg-white transition-colors max-w-[calc(100%-1.25rem)]"
          aria-label={
            product.reviewCount > 0
              ? `Rated ${product.avgRating.toFixed(1)} out of 5 from ${product.reviewCount} reviews`
              : "No reviews yet"
          }
        >
          {product.reviewCount > 0 ? (
            <>
              <span className="font-bold text-foreground">
                {product.avgRating.toFixed(1)}
              </span>
              <Star className="size-3 fill-emerald-600 text-emerald-600 shrink-0" />
              <span className="text-muted-foreground">
                ({product.reviewCount.toLocaleString("en-IN")})
              </span>
            </>
          ) : (
            <>
              <Star className="size-3 text-muted-foreground/60 shrink-0" />
              <span className="text-[10px] text-muted-foreground truncate">
                No reviews yet
              </span>
            </>
          )}
        </Link>

        <Link href={`/products/${product.slug}`} className="relative block h-full w-full">
          {(hasHovered ? imageList : imageList.slice(0, 1)).map((img, i) => (
            <img
              key={img.id || i}
              src={img.url}
              alt={img.altText || product.name}
              loading={i === 0 ? "lazy" : "eager"}
              className={`absolute inset-0 h-full w-full object-cover transition-all duration-300 group-hover:scale-105 ${i === activeImgIdx ? "opacity-100" : "opacity-0"
                }`}
            />
          ))}
        </Link>
      </div>

      {/* Below-Card Title, Price & Add to Cart */}
      <div
        className={`flex flex-col gap-1.5 ${
          layout === "list"
            ? "flex-1 py-1"
            : fullBleedImage
              ? "flex-1 p-2.5 sm:p-3"
              : "flex-1 pt-2.5 px-0.5"
        }`}
      >
        <Link href={`/products/${product.slug}`} className="block">
          <h3 className="text-[13px] sm:text-sm font-medium leading-snug text-foreground line-clamp-2 group-hover:text-primary transition-colors">
            {product.name}
          </h3>
        </Link>

        <div className="flex flex-nowrap items-center justify-between gap-1 sm:gap-1.5 min-w-0">
          <div className="flex flex-nowrap items-baseline gap-1 sm:gap-1.5 min-w-0">
            <span className="text-xs sm:text-sm font-bold tracking-tight text-foreground whitespace-nowrap shrink-0">
              {formatINR(product.pricing.effectivePrice)}
            </span>
            {product.pricing.discountAmount > 0 && (
              <span className="text-[10px] sm:text-[11px] tracking-tight text-muted-foreground whitespace-nowrap truncate">
                <span className="hidden xl:inline">MRP </span>
                <span className="line-through">{formatINR(product.pricing.mrp)}</span>
              </span>
            )}
          </div>
          {outOfStock ? (
            <Badge variant="destructive" className="rounded-full px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-semibold tracking-tight whitespace-nowrap shadow-xs shrink-0">
              Out of Stock
            </Badge>
          ) : product.pricing.discountPercent > 0 ? (
            <Badge variant="success" className="rounded-full px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-semibold tracking-tight whitespace-nowrap shadow-xs shrink-0">
              {product.pricing.discountPercent}% OFF
            </Badge>
          ) : product.isPopular ? (
            <Badge variant="success" className="rounded-full px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-semibold tracking-tight whitespace-nowrap shadow-xs shrink-0">
              New
            </Badge>
          ) : null}
        </div>

        {product.pricing.effectivePrice >= 8 && (
          <p className="text-xs sm:text-[13px] font-medium text-muted-foreground whitespace-nowrap">
            EMI{" "}
            <span className="font-semibold text-foreground">
              {formatINR(product.pricing.effectivePrice / 8)}
            </span>
            /month
          </p>
        )}

        <div className={layout === "list" ? "pt-1" : "mt-auto pt-1"}>
          <Button
            type="button"
            size="sm"
            variant={added ? "secondary" : "default"}
            onClick={onAdd}
            disabled={outOfStock || adding}
            className={layout === "list" ? "w-full sm:w-auto rounded-full px-5" : "w-full rounded-full"}
          >
            {outOfStock ? (
              "Out of Stock"
            ) : added ? (
              <>
                <Check className="size-3.5" /> Added
              </>
            ) : adding ? (
              "Adding..."
            ) : (
              "Add to Cart"
            )}
          </Button>
        </div>
      </div>
    </article>
  );
}
