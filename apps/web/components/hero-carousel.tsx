"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, CheckCircle2, ShieldCheck, Wrench } from "lucide-react";

export type HeroSlide = {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  ctaText: string | null;
  ctaUrl: string | null;
};

export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [idx, setIdx] = React.useState(0);
  const touchStart = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (slides.length <= 1) return;
    const t = setInterval(() => {
      setIdx((i) => (i + 1) % slides.length);
    }, 5500);
    return () => clearInterval(t);
  }, [slides.length]);

  if (slides.length === 0) return null;
  const active = slides[idx]!;

  function prev() {
    setIdx((i) => (i - 1 + slides.length) % slides.length);
  }
  function next() {
    setIdx((i) => (i + 1) % slides.length);
  }

  return (
    <section
      className="relative w-full overflow-hidden bg-white border-b border-border"
      onTouchStart={(e) => {
        touchStart.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStart.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStart.current;
        if (dx > 45) prev();
        else if (dx < -45) next();
        touchStart.current = null;
      }}
    >
      <div className="relative w-full min-h-[340px] sm:min-h-[380px] lg:h-[400px] flex items-center">
        {/* Full-bleed Banner Image */}
        <img
          src={active.imageUrl}
          alt={active.title}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/80 to-white/25 lg:via-white/70 lg:to-transparent" />

        {/* Copy Overlay */}
        <div className="relative z-10 w-full max-w-7xl mx-auto px-12 sm:px-14 lg:px-16 py-6 sm:py-8">
          <div className="max-w-xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-secondary/95 px-3 py-1 text-xs font-bold text-primary">
              <ShieldCheck className="size-4 text-success" />
              Authorized Water Purifier Specialists Since 2008
            </div>
            <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-foreground leading-tight">
              {active.title}
            </h1>
            {active.subtitle && (
              <p className="text-sm sm:text-base text-muted-foreground max-w-lg leading-relaxed">
                {active.subtitle}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={active.ctaUrl || "/shop"}
                className="inline-flex items-center gap-2 rounded-full bg-success hover:bg-[#258220] px-6 py-2.5 text-sm font-bold text-white shadow-md transition-all"
              >
                <span>{active.ctaText || "Shop Now"}</span>
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/offers"
                className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-white/90 px-5 py-2.5 text-sm font-bold text-primary hover:bg-primary hover:text-white transition-colors"
              >
                View Flash Offers
              </Link>
            </div>
            <div className="pt-1 flex flex-wrap gap-4 text-xs font-semibold text-foreground/85">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-success" /> 100% Genuine Units
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Wrench className="size-4 text-primary" /> Free Installation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-accent" /> GST Invoice & Warranty
              </span>
            </div>
          </div>
        </div>

        {/* Arrows */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous banner"
              className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 rounded-full bg-white/90 p-2.5 shadow-md border border-border hover:bg-white"
            >
              <ChevronLeft className="size-4 text-foreground" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next banner"
              className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 rounded-full bg-white/90 p-2.5 shadow-md border border-border hover:bg-white"
            >
              <ChevronRight className="size-4 text-foreground" />
            </button>
          </>
        )}

        {/* Dots */}
        {slides.length > 1 && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex justify-center gap-2">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setIdx(i)}
                aria-label={`Slide ${i + 1}`}
                className={`h-2 rounded-full transition-all ${
                  i === idx ? "w-8 bg-primary" : "w-2 bg-primary/30"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
