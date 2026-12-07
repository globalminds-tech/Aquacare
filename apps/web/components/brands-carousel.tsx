"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type TopBrandItem = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
};

export function BrandsCarousel({ brands }: { brands: TopBrandItem[] }) {
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const pausedRef = React.useRef(false);
  const fracRef = React.useRef(0);
  const [canScroll, setCanScroll] = React.useState(false);

  const shouldLoop = brands.length > 1;
  const renderedBrands = React.useMemo(
    () => (shouldLoop ? [...brands, ...brands] : brands),
    [brands, shouldLoop]
  );

  const syncScrollability = React.useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const singleSetWidth = shouldLoop ? el.scrollWidth / 2 : el.scrollWidth;
    setCanScroll(singleSetWidth > el.clientWidth + 4);
  }, [shouldLoop]);

  React.useEffect(() => {
    const raf = requestAnimationFrame(syncScrollability);
    const el = scrollerRef.current;
    if (!el || typeof ResizeObserver === "undefined") {
      return () => cancelAnimationFrame(raf);
    }
    const ro = new ResizeObserver(() => {
      syncScrollability();
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [brands.length, syncScrollability]);

  React.useEffect(() => {
    if (!shouldLoop) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(64, Math.max(0, now - lastTime));
      lastTime = now;
      const el = scrollerRef.current;
      if (el && !pausedRef.current) {
        const loopWidth = el.scrollWidth / 2;
        if (loopWidth > el.clientWidth + 4) {
          fracRef.current += (dt / 1000) * 44;
          const step = Math.floor(fracRef.current);
          if (step >= 1) {
            fracRef.current -= step;
            el.scrollLeft += step;
            if (el.scrollLeft >= loopWidth) {
              el.scrollLeft -= loopWidth;
            }
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [shouldLoop]);

  function handleLoopBounds() {
    const el = scrollerRef.current;
    if (!el || !shouldLoop) return;
    const loopWidth = el.scrollWidth / 2;
    if (loopWidth <= 0) return;
    if (el.scrollLeft >= loopWidth) {
      el.scrollLeft -= loopWidth;
    }
  }

  function scrollByDirection(direction: -1 | 1) {
    const el = scrollerRef.current;
    if (!el) return;
    const step = Math.max(240, Math.round(el.clientWidth * 0.6));
    if (shouldLoop && direction === -1 && el.scrollLeft < step) {
      const loopWidth = el.scrollWidth / 2;
      el.scrollLeft += loopWidth;
    }
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  }

  if (brands.length === 0) return null;

  return (
    <div
      className="relative"
      onMouseEnter={() => {
        pausedRef.current = true;
      }}
      onMouseLeave={() => {
        pausedRef.current = false;
      }}
      onFocusCapture={() => {
        pausedRef.current = true;
      }}
      onBlurCapture={() => {
        pausedRef.current = false;
      }}
      onTouchStart={() => {
        pausedRef.current = true;
      }}
      onTouchEnd={() => {
        pausedRef.current = false;
      }}
    >
      <div
        ref={scrollerRef}
        onScroll={handleLoopBounds}
        className="flex flex-nowrap gap-3 sm:gap-4 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {renderedBrands.map((b, idx) => {
          const isClone = shouldLoop && idx >= brands.length;
          return (
            <Link
              key={`${b.id}-${idx}`}
              href={`/brands/${b.slug}`}
              aria-label={b.name}
              aria-hidden={isClone || undefined}
              tabIndex={isClone ? -1 : undefined}
              className="group shrink-0 w-[calc((100%-24px)/2.6)] sm:w-[calc((100%-32px)/3)] md:w-[calc((100%-48px)/4)] lg:w-[calc((100%-64px)/5)] block"
            >
              <div className="w-full aspect-[1552/1013] rounded-2xl overflow-hidden bg-white border border-border/60 shadow-xs flex items-center justify-center group-hover:shadow-md group-hover:-translate-y-0.5 transition-all">
                {b.logoUrl ? (
                  <img
                    src={b.logoUrl}
                    alt={b.name}
                    loading="lazy"
                    className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <span className="font-bold text-base text-primary px-3 text-center">{b.name}</span>
                )}
              </div>
            </Link>
          );
        })}
      </div>

      {canScroll && (
        <>
          <button
            type="button"
            onClick={() => scrollByDirection(-1)}
            aria-label="Scroll brands left"
            className="absolute -left-2 sm:-left-4 top-1/2 -translate-y-1/2 z-10 rounded-full bg-white/95 size-9 sm:size-10 flex items-center justify-center shadow-md border border-border/80 hover:bg-white hover:scale-105 transition-all"
          >
            <ChevronLeft className="size-4 text-foreground" />
          </button>

          <button
            type="button"
            onClick={() => scrollByDirection(1)}
            aria-label="Scroll brands right"
            className="absolute -right-2 sm:-right-4 top-1/2 -translate-y-1/2 z-10 rounded-full bg-white/95 size-9 sm:size-10 flex items-center justify-center shadow-md border border-border/80 hover:bg-white hover:scale-105 transition-all"
          >
            <ChevronRight className="size-4 text-foreground" />
          </button>
        </>
      )}
    </div>
  );
}
