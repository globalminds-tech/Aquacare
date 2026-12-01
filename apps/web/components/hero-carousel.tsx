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

function isVideoMediaUrl(url: string): boolean {
  const clean = url.split("?")[0]?.toLowerCase() ?? "";
  return clean.endsWith(".mp4") || clean.endsWith(".webm") || clean.endsWith(".mov") || clean.endsWith(".m4v");
}

function renderStyledTitle(title: string) {
  const words = title.trim().split(/\s+/);
  if (words.length <= 2) {
    return <span className="text-primary">{title}</span>;
  }
  const splitAt = Math.max(1, words.length - 2);
  const leading = words.slice(0, splitAt).join(" ");
  const trailing = words.slice(splitAt).join(" ");
  return (
    <>
      <span>{leading} </span>
      <span className="text-primary underline decoration-amber-400 decoration-[3px] underline-offset-8">
        {trailing}
      </span>
    </>
  );
}

export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [idx, setIdx] = React.useState(0);
  const [wideMap, setWideMap] = React.useState<Record<string, boolean>>({});
  const touchStart = React.useRef<number | null>(null);

  const activeSlide = slides[idx];
  const activeIsVideo = activeSlide ? isVideoMediaUrl(activeSlide.imageUrl) : false;

  React.useEffect(() => {
    if (slides.length <= 1 || activeIsVideo) return;
    const t = setTimeout(() => {
      setIdx((i) => (i + 1) % slides.length);
    }, 5500);
    return () => clearTimeout(t);
  }, [slides.length, activeIsVideo, idx]);

  React.useEffect(() => {
    slides.forEach((slide) => {
      if (isVideoMediaUrl(slide.imageUrl)) return;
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
  const isVideo = isVideoMediaUrl(active.imageUrl);
  const isWide = !isVideo && wideMap[active.id] !== false;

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
            className="block relative w-full bg-cover bg-center"
            style={{ backgroundImage: "url('/images/hero-bg.jpg')" }}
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
          <div
            className="relative w-full min-h-[320px] sm:min-h-[360px] lg:h-[400px] flex items-center bg-cover bg-center overflow-hidden"
            style={{ backgroundImage: "url('/images/hero-bg.jpg')" }}
          >
            {/* Soft left readability wash over the sky-blue background theme */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/55 via-white/20 to-transparent md:from-white/35 md:via-transparent" />

            <div className="relative z-10 w-full max-w-7xl mx-auto px-12 sm:px-14 lg:px-16 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              {/* Left Copy */}
              <div className="lg:col-span-6 space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/90 px-3.5 py-1 text-xs font-bold text-primary shadow-xs border border-white">
                  <ShieldCheck className="size-4 text-success" />
                  Authorized Water Purifier Specialists Since 2008
                </div>
                <h1 className="text-2xl sm:text-4xl lg:text-[40px] font-extrabold tracking-tight text-foreground leading-tight">
                  {renderStyledTitle(active.title)}
                </h1>
                {active.subtitle && (
                  <p className="text-sm sm:text-base text-foreground/80 max-w-lg leading-relaxed font-medium">
                    {active.subtitle}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href={active.ctaUrl || "/shop"}
                    className="inline-flex items-center gap-2 rounded-full bg-success hover:bg-[#258220] px-6 py-2.5 text-sm font-bold text-white shadow-md transition-all"
                  >
                    <span>{active.ctaText || "Shop Purifiers"}</span>
                    <ArrowRight className="size-4" />
                  </Link>
                  <Link
                    href="/offers"
                    className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-white/90 px-5 py-2.5 text-sm font-bold text-primary hover:bg-primary hover:text-white transition-colors"
                  >
                    View Flash Offers
                  </Link>
                </div>
                <div className="pt-1 flex flex-wrap gap-4 text-xs font-semibold text-foreground/90">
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
                {isVideo ? (
                  <video
                    key={active.id}
                    src={active.imageUrl}
                    autoPlay
                    muted
                    playsInline
                    onEnded={() => {
                      if (slides.length > 1) next();
                    }}
                    className="w-full h-auto max-h-[260px] sm:max-h-[340px] lg:max-h-[380px] rounded-2xl object-contain shadow-lg block"
                  />
                ) : (
                  <>
                    <div className="relative h-48 sm:h-60 lg:h-72 w-full max-w-sm rounded-2xl bg-white/85 backdrop-blur-xs p-3 shadow-lg border border-white/90 flex items-center justify-center">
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
                  </>
                )}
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
              className={`h-2 rounded-full transition-all ${i === idx ? "w-7 bg-primary" : "w-2 bg-primary/25 hover:bg-primary/45"
                }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
