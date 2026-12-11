"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type TopBrandItem = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
};

export function BrandsCarousel({ brands }: { brands: TopBrandItem[] }) {
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const trackRef = React.useRef<HTMLDivElement>(null);
  const [paused, setPaused] = React.useState(false);
  const [index, setIndex] = React.useState(0);
  const [animate, setAnimate] = React.useState(true);
  const [cardStride, setCardStride] = React.useState(0);
  const [visibleCount, setVisibleCount] = React.useState(5);

  const canScroll = brands.length > visibleCount;
  const renderedBrands = React.useMemo(
    () => (canScroll ? [...brands, ...brands] : brands),
    [brands, canScroll]
  );

  const syncLayout = React.useCallback(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;

    const firstCard = track.firstElementChild as HTMLElement | null;
    const gap =
      parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap || "16") || 16;
    const stride = firstCard ? firstCard.offsetWidth + gap : 0;
    const vw = viewport.clientWidth;
    const vis = stride > 0 ? Math.max(1, Math.floor((vw + gap + 2) / stride)) : 5;

    setCardStride(stride);
    setVisibleCount(vis);
    if (brands.length <= vis) {
      setAnimate(false);
      setIndex(0);
    }
  }, [brands.length]);

  React.useEffect(() => {
    const raf = requestAnimationFrame(syncLayout);
    const viewport = viewportRef.current;
    if (!viewport || typeof ResizeObserver === "undefined") {
      return () => cancelAnimationFrame(raf);
    }
    const ro = new ResizeObserver(syncLayout);
    ro.observe(viewport);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [syncLayout]);

  const stepBy = React.useCallback(
    (delta: number) => {
      if (!canScroll || brands.length <= 1) return;

      if (delta < 0 && index === 0) {
        setAnimate(false);
        setIndex(brands.length);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            setAnimate(true);
            setIndex(brands.length - 1);
          });
        });
        return;
      }

      setAnimate(true);
      setIndex((prev) => {
        const next = prev + delta;
        if (next > brands.length) return brands.length;
        if (next < 0) return 0;
        return next;
      });
    },
    [brands.length, canScroll, index]
  );

  React.useEffect(() => {
    if (!canScroll || paused || brands.length <= 1) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const timer = setInterval(() => {
      stepBy(1);
    }, 3000);
    return () => clearInterval(timer);
  }, [canScroll, paused, brands.length, stepBy]);

  function handleTransitionEnd() {
    if (canScroll && index >= brands.length) {
      setAnimate(false);
      setIndex(0);
    }
  }

  if (brands.length === 0) return null;

  const translateX = canScroll ? -(index * cardStride) : 0;

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div ref={viewportRef} className="overflow-hidden py-1">
        <div
          ref={trackRef}
          onTransitionEnd={handleTransitionEnd}
          style={{
            transform: `translate3d(${translateX}px, 0, 0)`,
            transition: animate ? "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)" : "none",
          }}
          className="flex flex-nowrap gap-3 sm:gap-4"
        >
          {renderedBrands.map((b, idx) => {
            const isClone = canScroll && idx >= brands.length;
            return (
              <Link
                key={`${b.id}-${idx}`}
                href={`/brands/${b.slug}`}
                prefetch={false}
                aria-label={b.name}
                aria-hidden={isClone || undefined}
                tabIndex={isClone ? -1 : undefined}
                className="group shrink-0 w-[calc((100%-24px)/2.6)] sm:w-[calc((100%-32px)/3)] md:w-[calc((100%-48px)/4)] lg:w-[calc((100%-64px)/5)] block"
              >
                <div className="relative w-full aspect-[1552/1013] rounded-2xl overflow-hidden bg-white border border-border/60 flex items-center justify-center">
                  {b.logoUrl ? (
                    <Image
                      src={b.logoUrl}
                      alt={b.name}
                      fill
                      sizes="(max-width: 640px) 40vw, (max-width: 1024px) 25vw, 260px"
                      unoptimized={b.logoUrl.startsWith("data:")}
                      className="object-cover object-center"
                    />
                  ) : (
                    <span className="font-bold text-base text-primary px-3 text-center">
                      {b.name}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {canScroll && (
        <>
          <button
            type="button"
            onClick={() => stepBy(-1)}
            aria-label="Scroll brands left"
            className="absolute -left-2 sm:-left-4 top-1/2 -translate-y-1/2 z-10 rounded-full bg-white/95 size-9 sm:size-10 flex items-center justify-center shadow-md border border-border/80 hover:bg-white"
          >
            <ChevronLeft className="size-4 text-foreground" />
          </button>

          <button
            type="button"
            onClick={() => stepBy(1)}
            aria-label="Scroll brands right"
            className="absolute -right-2 sm:-right-4 top-1/2 -translate-y-1/2 z-10 rounded-full bg-white/95 size-9 sm:size-10 flex items-center justify-center shadow-md border border-border/80 hover:bg-white"
          >
            <ChevronRight className="size-4 text-foreground" />
          </button>
        </>
      )}
    </div>
  );
}
