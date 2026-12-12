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
  const pausedRef = React.useRef(false);
  const offsetRef = React.useRef(0);
  const nudgeRef = React.useRef(0);
  const cardStrideRef = React.useRef(0);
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

    cardStrideRef.current = stride;
    setVisibleCount(vis);
    if (brands.length <= vis) {
      offsetRef.current = 0;
      nudgeRef.current = 0;
      track.style.transform = "translate3d(0px, 0, 0)";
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
      if (!canScroll || brands.length <= 1 || cardStrideRef.current <= 0) return;
      nudgeRef.current += delta * cardStrideRef.current;
    },
    [brands.length, canScroll]
  );

  React.useEffect(() => {
    const track = trackRef.current;
    if (!track || !canScroll || brands.length <= 1) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    const speedPxPerSec = 55;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const loopWidth = brands.length * cardStrideRef.current;
      if (loopWidth > 0) {
        let next = offsetRef.current;
        if (!pausedRef.current) {
          next += speedPxPerSec * dt;
        }
        if (Math.abs(nudgeRef.current) > 0.5) {
          const step = nudgeRef.current * Math.min(1, dt * 12);
          next += step;
          nudgeRef.current -= step;
        } else if (nudgeRef.current !== 0) {
          next += nudgeRef.current;
          nudgeRef.current = 0;
        }
        offsetRef.current = ((next % loopWidth) + loopWidth) % loopWidth;
        track.style.transform = `translate3d(${-offsetRef.current}px, 0, 0)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [canScroll, brands.length]);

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
      <div ref={viewportRef} className="overflow-hidden py-1">
        <div
          ref={trackRef}
          className="flex flex-nowrap gap-3 sm:gap-4 will-change-transform"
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
