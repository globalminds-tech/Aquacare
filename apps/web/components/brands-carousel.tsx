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
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(false);

  const syncScrollButtons = React.useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  React.useEffect(() => {
    const raf = requestAnimationFrame(syncScrollButtons);
    const el = scrollerRef.current;
    if (!el || typeof ResizeObserver === "undefined") {
      return () => cancelAnimationFrame(raf);
    }
    const ro = new ResizeObserver(() => {
      syncScrollButtons();
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [brands.length, syncScrollButtons]);

  function scrollByDirection(direction: -1 | 1) {
    const el = scrollerRef.current;
    if (!el) return;
    const step = Math.max(240, Math.round(el.clientWidth * 0.78));
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  }

  if (brands.length === 0) return null;

  return (
    <div className="relative">
      <div
        ref={scrollerRef}
        onScroll={syncScrollButtons}
        className="flex flex-nowrap gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {brands.map((b) => (
          <Link
            key={b.id}
            href={`/brands/${b.slug}`}
            className="group snap-start shrink-0 w-[calc((100%-16px)/2)] sm:w-[calc((100%-32px)/3)] md:w-[calc((100%-48px)/4)] lg:w-[calc((100%-64px)/5)] flex flex-col items-center gap-2"
          >
            <div className="w-full aspect-[1568/1003] rounded-2xl overflow-hidden bg-gradient-to-b from-[#e8f5ff] to-white border border-sky-100/80 shadow-xs flex items-center justify-center group-hover:shadow-md group-hover:-translate-y-0.5 transition-all">
              {b.logoUrl ? (
                <img
                  src={b.logoUrl}
                  alt={b.name}
                  loading="lazy"
                  className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <span className="font-bold text-base text-primary px-3 text-center">{b.name}</span>
              )}
            </div>
            <span className="text-xs font-bold text-foreground truncate w-full text-center group-hover:text-primary transition-colors">
              {b.name}
            </span>
          </Link>
        ))}
      </div>

      {canScrollLeft && (
        <button
          type="button"
          onClick={() => scrollByDirection(-1)}
          aria-label="Scroll brands left"
          className="absolute -left-2 sm:-left-4 top-[calc(50%-14px)] -translate-y-1/2 z-10 rounded-full bg-white/95 size-9 sm:size-10 flex items-center justify-center shadow-md border border-border/80 hover:bg-white hover:scale-105 transition-all"
        >
          <ChevronLeft className="size-4 text-foreground" />
        </button>
      )}

      {canScrollRight && (
        <button
          type="button"
          onClick={() => scrollByDirection(1)}
          aria-label="Scroll brands right"
          className="absolute -right-2 sm:-right-4 top-[calc(50%-14px)] -translate-y-1/2 z-10 rounded-full bg-white/95 size-9 sm:size-10 flex items-center justify-center shadow-md border border-border/80 hover:bg-white hover:scale-105 transition-all"
        >
          <ChevronRight className="size-4 text-foreground" />
        </button>
      )}
    </div>
  );
}
