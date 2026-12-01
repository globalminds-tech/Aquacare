"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Droplets,
  ShieldCheck,
  Wrench,
} from "lucide-react";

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
  const [wideMap, setWideMap] = React.useState<Record<string, boolean>>({});
  const touchStart = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (slides.length <= 1) return;
    const t = setInterval(() => {
      setIdx((i) => (i + 1) % slides.length);
    }, 5500);
    return () => clearInterval(t);
  }, [slides.length]);

  React.useEffect(() => {
    slides.forEach((slide) => {
      const img = new window.Image();
      img.onload = () => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          const isWide = img.naturalWidth / img.naturalHeight >= 1.9;
          setWideMap((prev) =>
            prev[slide.id] === isWide ? prev : { ...prev, [slide.id]: isWide }
          );
        }
      };
      img.src = slide.imageUrl;
    });
  }, [slides]);

  if (slides.length === 0) return null;
  const active = slides[idx]!;
  const isWide = wideMap[active.id] !== false;

  function handleImageLoad(slideId: string, img: HTMLImageElement) {
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      const wide = img.naturalWidth / img.naturalHeight >= 1.9;
      setWideMap((prev) => (prev[slideId] === wide ? prev : { ...prev, [slideId]: wide }));
    }
  }

  function prev() {
    setIdx((i) => (i - 1 + slides.length) % slides.length);
  }
  function next() {
    setIdx((i) => (i + 1) % slides.length);
  }

  return (
    <section
      className="relative w-full overflow-hidden bg-[#F1F8FE] border-b border-border"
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
      <div className="relative w-full">
        {isWide ? (
          <Link
            href={active.ctaUrl || "/shop"}
            aria-label={active.title}
            className="block relative w-full bg-gradient-to-r from-[#eef8ff] via-[#cbe9ff] to-[#6ec3f7]"
          >
            <h1 className="sr-only">{active.title}</h1>
            <img
              src={active.imageUrl}
              alt={active.title}
              onLoad={(e) => handleImageLoad(active.id, e.currentTarget)}
              className="w-full h-auto max-h-[460px] object-cover object-center block mx-auto"
            />
          </Link>
        ) : (
          <div className="relative w-full min-h-[320px] sm:min-h-[360px] lg:h-[400px] flex items-center bg-gradient-to-br from-[#f2f9ff] via-[#d4edff] to-[#6ec3f7] overflow-hidden">
            {/* Subtle water wave backdrop */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1440 120"
              preserveAspectRatio="none"
              className="pointer-events-none absolute bottom-0 left-0 w-full h-16 sm:h-24 text-sky-400/25"
            >
              <path
                fill="currentColor"
                d="M0,64 C240,120 480,10 720,64 C960,118 1200,20 1440,64 L1440,120 L0,120 Z"
              />
            </svg>

            <div className="relative z-10 w-full max-w-7xl mx-auto px-12 sm:px-14 lg:px-16 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              {/* Left Copy */}
              <div className="lg:col-span-6 space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/90 px-3.5 py-1 text-xs font-bold text-primary shadow-xs border border-white">
                  <ShieldCheck className="size-4 text-success" />
                  Authorized Water Purifier Specialists Since 2008
                </div>
                <h1 className="text-2xl sm:text-4xl lg:text-[40px] font-extrabold tracking-tight text-foreground leading-tight">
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
                    <span>{active.ctaText || "Shop Purifiers"}</span>
                    <ArrowRight className="size-4" />
                  </Link>
                  <Link
                    href="/offers"
                    className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-white/95 px-5 py-2.5 text-sm font-bold text-primary hover:bg-primary hover:text-white transition-colors"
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
                    <ShieldCheck className="size-4 text-accent" /> GST Invoice &amp; Warranty
                  </span>
                </div>
              </div>

              {/* Right Visual + Feature Pills */}
              <div className="lg:col-span-6 flex items-center justify-center lg:justify-end gap-4">
                <div className="relative h-48 sm:h-60 lg:h-72 w-full max-w-sm rounded-2xl bg-white/90 p-3 shadow-lg border border-white/80 flex items-center justify-center">
                  <img
                    src={active.imageUrl}
                    alt={active.title}
                    onLoad={(e) => handleImageLoad(active.id, e.currentTarget)}
                    className="max-h-full max-w-full object-contain rounded-xl"
                  />
                </div>
                <div className="hidden xl:flex flex-col gap-3 shrink-0">
                  <div className="flex items-center gap-2.5 rounded-full bg-white/75 backdrop-blur-xs px-3.5 py-2 shadow-xs border border-white/80 text-xs font-bold text-foreground">
                    <span className="flex size-7 items-center justify-center rounded-full bg-sky-500 text-white font-extrabold text-[11px]">
                      pH+
                    </span>
                    pH Balance
                  </div>
                  <div className="flex items-center gap-2.5 rounded-full bg-white/75 backdrop-blur-xs px-3.5 py-2 shadow-xs border border-white/80 text-xs font-bold text-foreground">
                    <span className="flex size-7 items-center justify-center rounded-full bg-amber-600 text-white font-extrabold text-[11px]">
                      Cu
                    </span>
                    Active Copper
                  </div>
                  <div className="flex items-center gap-2.5 rounded-full bg-white/75 backdrop-blur-xs px-3.5 py-2 shadow-xs border border-white/80 text-xs font-bold text-foreground">
                    <span className="flex size-7 items-center justify-center rounded-full bg-primary text-white">
                      <Droplets className="size-3.5" />
                    </span>
                    <span>
                      Safer &amp;
                      <br />
                      Healthier Water
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Arrows */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous banner"
              className="absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 z-20 rounded-full bg-white/95 size-8 sm:size-10 flex items-center justify-center shadow-md border border-border/80 hover:bg-white transition-transform hover:scale-105"
            >
              <ChevronLeft className="size-4 text-foreground" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next banner"
              className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 z-20 rounded-full bg-white/95 size-8 sm:size-10 flex items-center justify-center shadow-md border border-border/80 hover:bg-white transition-transform hover:scale-105"
            >
              <ChevronRight className="size-4 text-foreground" />
            </button>
          </>
        )}
      </div>

      {/* Dots Strip */}
      {slides.length > 1 && (
        <div className="flex justify-center items-center gap-2 py-2.5 bg-[#F1F8FE]">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIdx(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-2 rounded-full transition-all ${
                i === idx ? "w-7 bg-primary" : "w-2 bg-primary/25 hover:bg-primary/45"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
